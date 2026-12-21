
// import type { IProduct } from "./product.interface.ts";
// import { getProductCollection } from "./product.model.ts";

// export const createProduct = async (product: IProduct) => {
//   const result = await getProductCollection().insertOne({
//     ...product,
//     status: "pending",
//     createdAt: new Date(),
//     updatedAt: new Date(),
//   });

//   return result;
// };

// export const getSellerProducts = async (sellerId: string) => {
//   const products = await getProductCollection()
//     .find({ sellerId })
//     .sort({ createdAt: -1 })
//     .toArray();

//   return products;
// };


import { ObjectId } from "mongodb";
import type { IProduct } from "./product.interface.ts";
import { getProductCollection } from "./product.model.ts";
import { supabase } from "../../config/supabase.ts";
import { getDB } from "../../config/db.ts";

const bucketName = process.env.SUPABASE_BUCKET_NAME;

export const createProduct = async (product: IProduct) => {
  if (!ObjectId.isValid(product.sellerId)) {
    throw new Error("Invalid seller ID");
  }

  const seller = await getDB()
    .collection("user")
    .findOne({ _id: new ObjectId(product.sellerId) });

  if (!seller) {
    throw new Error("Seller not found");
  }

  if (seller.status === "blocked") {
    throw new Error("Your account is blocked");
  }

  const result = await getProductCollection().insertOne({
    ...product,
    status: "pending",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return result;
};

export const getSellerProducts = async (
  sellerId: string,
  page = 1,
  limit = 8
) => {
  const currentPage = Math.max(1, page);
  const perPage = Math.min(50, Math.max(1, limit));
  const skip = (currentPage - 1) * perPage;

  const [aggResult] = await getProductCollection()
    .aggregate([
      { $match: { sellerId } },
      {
        $facet: {
          totalCount: [{ $count: "count" }],
          pendingCount: [{ $match: { status: "pending" } }, { $count: "count" }],
          approvedCount: [{ $match: { status: "approved" } }, { $count: "count" }],
          rejectedCount: [{ $match: { status: "rejected" } }, { $count: "count" }],
          products: [
            { $sort: { createdAt: -1 } },
            { $skip: skip },
            { $limit: perPage },
            {
              $lookup: {
                from: "orders",
                let: { productId: { $toString: "$_id" } },
                pipeline: [
                  { $match: { paymentStatus: "paid" } },
                  { $unwind: "$items" },
                  {
                    $match: {
                      $expr: { $eq: ["$items.productId", "$$productId"] },
                    },
                  },
                  {
                    $group: {
                      _id: null,
                      sales: { $sum: "$items.quantity" },
                    },
                  },
                ],
                as: "salesData",
              },
            },
            {
              $lookup: {
                from: "reviews",
                let: { productId: { $toString: "$_id" } },
                pipeline: [
                  {
                    $match: {
                      $expr: {
                        $and: [
                          { $eq: ["$productId", "$$productId"] },
                          { $eq: ["$status", "visible"] },
                        ],
                      },
                    },
                  },
                  {
                    $group: {
                      _id: null,
                      avgRating: { $avg: "$rating" },
                    },
                  },
                ],
                as: "reviewData",
              },
            },
            {
              $addFields: {
                sales: {
                  $ifNull: [{ $arrayElemAt: ["$salesData.sales", 0] }, 0],
                },
                rating: {
                  $let: {
                    vars: {
                      avg: { $arrayElemAt: ["$reviewData.avgRating", 0] },
                    },
                    in: {
                      $cond: [
                        { $gt: ["$$avg", 0] },
                        { $round: ["$$avg", 1] },
                        null,
                      ],
                    },
                  },
                },
              },
            },
            {
              $project: {
                salesData: 0,
                reviewData: 0,
              },
            },
          ],
        },
      },
    ])
    .toArray();

  const totalProducts = aggResult?.totalCount?.[0]?.count ?? 0;

  return {
    products: aggResult?.products ?? [],
    summary: {
      total: totalProducts,
      pending: aggResult?.pendingCount?.[0]?.count ?? 0,
      approved: aggResult?.approvedCount?.[0]?.count ?? 0,
      rejected: aggResult?.rejectedCount?.[0]?.count ?? 0,
    },
    pagination: {
      currentPage,
      totalPages: Math.ceil(totalProducts / perPage),
      totalProducts,
      limit: perPage,
    },
  };
};

// Update seller's own product
export const updateSellerProduct = async (
  productId: string,
  sellerId: string,
  updateData: Partial<IProduct>
) => {
  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const allowedFields = [
    "name",
    "category",
    "shortDescription",
    "description",
    "thumbnail",
    "previewImages",
    "regularPrice",
    "discountPrice",
    "tags",
  ];

  const filteredData: Record<string, unknown> = {};

  for (const field of allowedFields) {
    if (field in updateData) {
      filteredData[field] = updateData[field as keyof IProduct];
    }
  }

  if (Object.keys(filteredData).length === 0) {
    throw new Error("No valid fields provided for update");
  }

  const result = await getProductCollection().updateOne(
    {
      _id: new ObjectId(productId),
      sellerId,
    },
    {
      $set: {
        ...filteredData,
        status: "pending",
        rejectionReason: "",
        updatedAt: new Date(),
      },
    }
  );

  return result;
};

// Permanently delete seller's own product
export const deleteSellerProduct = async (
  productId: string,
  sellerId: string
) => {
  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const product = await getProductCollection().findOne({
    _id: new ObjectId(productId),
    sellerId,
  });

  if (!product) {
    throw new Error("Product not found or you do not own this product");
  }

  if (!bucketName) {
    throw new Error("Supabase bucket name is missing");
  }

  // Delete digital file from Supabase
  const { error } = await supabase.storage
    .from(bucketName)
    .remove([product.fileKey]);

  if (error) {
    throw new Error(error.message);
  }

  // Delete product from MongoDB
  const result = await getProductCollection().deleteOne({
    _id: new ObjectId(productId),
    sellerId,
  });

  return result;
};
// Update product status by admin
export const updateProductStatus = async (
  productId: string,
  status: "approved" | "rejected",
  rejectionReason?: string
) => {
  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const result = await getProductCollection().updateOne(
    { _id: new ObjectId(productId) },
    {
      $set: {
        status,
        rejectionReason: status === "rejected" ? rejectionReason : "",
        updatedAt: new Date(),
      },
    }
  );

  return result;
};

// Archive product by admin
export const archiveProduct = async (productId: string) => {
  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const result = await getProductCollection().updateOne(
    { _id: new ObjectId(productId) },
    {
      $set: {
        status: "archived",
        updatedAt: new Date(),
      },
    }
  );

  return result;
};

export interface AdminProductFilters {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}

// Get all products for admin with server-side search, filter, and pagination
export const getAllProducts = async (filters: AdminProductFilters = {}) => {
  const { search, status, page = 1, limit = 8 } = filters;

  const query: Record<string, any> = {};

  if (status && status !== "all") {
    query.status = status;
  }

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { category: { $regex: search, $options: "i" } },
    ];
  }

  const currentPage = Math.max(1, page);
  const perPage = Math.min(50, Math.max(1, limit));
  const skip = (currentPage - 1) * perPage;

  const collection = getProductCollection();
  const [totalProducts, products] = await Promise.all([
    collection.countDocuments(query),
    collection
      .find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(perPage)
      .toArray(),
  ]);

  return {
    products,
    pagination: {
      currentPage,
      totalPages: Math.ceil(totalProducts / perPage),
      totalProducts,
      limit: perPage,
    },
  };
};

// Permanently delete product by admin
export const deleteAdminProduct = async (productId: string) => {
  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const product = await getProductCollection().findOne({
    _id: new ObjectId(productId),
  });

  // Delete digital file from Supabase if one exists
  if (product?.fileKey) {
    if (!bucketName) {
      throw new Error("Supabase bucket name is missing");
    }

    const { error } = await supabase.storage
      .from(bucketName)
      .remove([product.fileKey]);

    if (error) {
      throw new Error(error.message);
    }
  }

  // Delete product from MongoDB
  const result = await getProductCollection().deleteOne({
    _id: new ObjectId(productId),
  });

  return result;
};



export interface PublicProductFilters {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  fileType?: string;
  sort?: "price_asc" | "price_desc" | "newest" | "popular";
  page?: number;
  limit?: number;
}

// export const getPublicProducts = async (
//   filters: PublicProductFilters
// ) => {
//   const {
//     search,
//     category,
//     minPrice,
//     maxPrice,
//     fileType,
//     sort = "newest",
//     page = 1,
//     limit = 8,
//   } = filters;

//   const query: Record<string, any> = {
//     status: "approved",
//   };

//   // Search by product name and description
//   if (search) {
//     query.$or = [
//       { name: { $regex: search, $options: "i" } },
//       { description: { $regex: search, $options: "i" } },
//     ];
//   }

//   // Category filter
//   // if (category) {
//   //   query.category = category;
//   // }
//   // Category filter (case-insensitive)
// if (category) {
//   query.category = {
//     $regex: `^${category}$`,
//     $options: "i",
//   };
// }

//   // File type filter
//   if (fileType) {
//     query.fileType = fileType;
//   }

//   // Effective selling price filter
//   if (minPrice !== undefined || maxPrice !== undefined) {
//     query.$expr = {
//       $and: [
//         ...(minPrice !== undefined
//           ? [
//               {
//                 $gte: [
//                   { $ifNull: ["$discountPrice", "$regularPrice"] },
//                   minPrice,
//                 ],
//               },
//             ]
//           : []),
//         ...(maxPrice !== undefined
//           ? [
//               {
//                 $lte: [
//                   { $ifNull: ["$discountPrice", "$regularPrice"] },
//                   maxPrice,
//                 ],
//               },
//             ]
//           : []),
//       ],
//     };
//   }

//   // Sorting
//   let sortOption: Record<string, 1 | -1> = {
//     createdAt: -1,
//   };

//   if (sort === "price_asc") {
//     sortOption = { regularPrice: 1 };
//   } else if (sort === "price_desc") {
//     sortOption = { regularPrice: -1 };
//   }
   

//   const collection = getProductCollection();

//   const currentPage = Math.max(1, page);
//   const perPage = Math.min(50, Math.max(1, limit));
//   const skip = (currentPage - 1) * perPage;

//   // Get total matching products
//   const totalProducts = await collection.countDocuments(query);

//   // Get products for current page
//   const products = await collection
//     .aggregate([
//       { $match: query },
//       {
//         $addFields: {
//           sellingPrice: {
//             $ifNull: ["$discountPrice", "$regularPrice"],
//           },
//         },
//       },
//       {
//         $sort:
//           sort === "price_asc"
//             ? { sellingPrice: 1 }
//             : sort === "price_desc"
//               ? { sellingPrice: -1 }
//               : sortOption,
//       },
//       { $skip: skip },
//       { $limit: perPage },
//       {
//         $lookup: {
//           from: "user",
//           let: { sellerId: "$sellerId" },
//           pipeline: [
//             {
//               $match: {
//                 $expr: {
//                   $eq: [
//                     "$_id",
//                     { $toObjectId: "$$sellerId" },
//                   ],
//                 },
//               },
//             },
//             {
//               $project: {
//                 name: 1,
//               },
//             },
//           ],
//           as: "seller",
//         },
//       },
//       {
//         $unwind: {
//           path: "$seller",
//           preserveNullAndEmptyArrays: true,
//         },
//       },
//       {
//         $project: {
//           fileKey: 0,
//         },
//       },
//     ])
//     .toArray();

//   return {
//     products,
//     pagination: {
//       currentPage,
//       totalPages: Math.ceil(totalProducts / perPage),
//       totalProducts,
//       limit: perPage,
//     },
//   };
// };


export const getPublicProducts = async (
  filters: PublicProductFilters
) => {
  const {
    search,
    category,
    minPrice,
    maxPrice,
    minRating,
    fileType,
    sort = "newest",
    page = 1,
    limit = 8,
  } = filters;

  const query: Record<string, any> = {
    status: "approved",
  };

  // Search by product name, description, tags, category, file type, and creator name
  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const matchingSellers = await getDB()
      .collection("user")
      .find(
        {
          role: "seller",
          status: { $ne: "blocked" },
          name: { $regex: escapedSearch, $options: "i" },
        },
        { projection: { _id: 1 } }
      )
      .toArray();

    const sellerIds = matchingSellers.map((seller) => String(seller._id));

    query.$or = [
      { name: { $regex: escapedSearch, $options: "i" } },
      { description: { $regex: escapedSearch, $options: "i" } },
      { tags: { $regex: escapedSearch, $options: "i" } },
      { category: { $regex: escapedSearch, $options: "i" } },
      { fileType: { $regex: escapedSearch, $options: "i" } },
      ...(sellerIds.length > 0 ? [{ sellerId: { $in: sellerIds } }] : []),
    ];
  }

  // Category filter (case-insensitive)
  if (category) {
    query.category = {
      $regex: `^${category}$`,
      $options: "i",
    };
  }

  // File type filter (case-insensitive)
  if (fileType) {
    query.fileType = {
      $regex: `^${fileType}$`,
      $options: "i",
    };
  }

  // Effective selling price filter
  if (minPrice !== undefined || maxPrice !== undefined) {
    query.$expr = {
      $and: [
        ...(minPrice !== undefined
          ? [
              {
                $gte: [
                  { $ifNull: ["$discountPrice", "$regularPrice"] },
                  minPrice,
                ],
              },
            ]
          : []),
        ...(maxPrice !== undefined
          ? [
              {
                $lte: [
                  { $ifNull: ["$discountPrice", "$regularPrice"] },
                  maxPrice,
                ],
              },
            ]
          : []),
      ],
    };
  }

  // Sorting
  let sortOption: Record<string, 1 | -1> = {
    createdAt: -1,
  };

  if (sort === "price_asc") {
    sortOption = { sellingPrice: 1 };
  } else if (sort === "price_desc") {
    sortOption = { sellingPrice: -1 };
  } else if (sort === "popular") {
    sortOption = { totalSales: -1, createdAt: -1 };
  }

  const collection = getProductCollection();

  const currentPage = Math.max(1, page);
  const perPage = Math.min(50, Math.max(1, limit));
  const skip = (currentPage - 1) * perPage;

  // Build aggregation pipeline
  const pipeline: any[] = [
    { $match: query },
    {
      $addFields: {
        sellingPrice: {
          $ifNull: ["$discountPrice", "$regularPrice"],
        },
      },
    },
    {
      $lookup: {
        from: "reviews",
        let: { productId: { $toString: "$_id" } },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$productId", "$$productId"] },
                  { $eq: ["$status", "visible"] },
                ],
              },
            },
          },
          {
            $group: {
              _id: null,
              averageRating: { $avg: "$rating" },
              totalReviews: { $sum: 1 },
            },
          },
        ],
        as: "reviewStats",
      },
    },
    {
      $addFields: {
        averageRating: {
          $round: [
            {
              $ifNull: [
                { $arrayElemAt: ["$reviewStats.averageRating", 0] },
                0,
              ],
            },
            1,
          ],
        },
        totalReviews: {
          $ifNull: [
            { $arrayElemAt: ["$reviewStats.totalReviews", 0] },
            0,
          ],
        },
      },
    },
  ];

  if (minRating !== undefined && minRating > 0) {
    pipeline.push({
      $match: {
        averageRating: { $gte: minRating },
      },
    });
  }

  // Calculate total sales only for popular sorting
  if (sort === "popular") {
    pipeline.push(
      {
        $lookup: {
          from: "orders",
          let: {
            productId: { $toString: "$_id" },
          },
          pipeline: [
            {
              $match: {
                paymentStatus: "paid",
              },
            },
            {
              $unwind: "$items",
            },
            {
              $match: {
                $expr: {
                  $eq: ["$items.productId", "$$productId"],
                },
              },
            },
            {
              $group: {
                _id: null,
                totalSales: {
                  $sum: "$items.quantity",
                },
              },
            },
          ],
          as: "salesData",
        },
      },
      {
        $addFields: {
          totalSales: {
            $ifNull: [
              { $arrayElemAt: ["$salesData.totalSales", 0] },
              0,
            ],
          },
        },
      }
    );
  }

  // Sorting, pagination, total count, and seller information
  const [aggResult] = await collection
    .aggregate([
      ...pipeline,
      {
        $facet: {
          totalCount: [{ $count: "count" }],
          products: [
            { $sort: sortOption },
            { $skip: skip },
            { $limit: perPage },
            {
              $lookup: {
                from: "user",
                let: {
                  sellerId: "$sellerId",
                },
                pipeline: [
                  {
                    $match: {
                      $expr: {
                        $eq: ["$_id", { $toObjectId: "$$sellerId" }],
                      },
                    },
                  },
                  {
                    $project: {
                      name: 1,
                    },
                  },
                ],
                as: "seller",
              },
            },
            {
              $unwind: {
                path: "$seller",
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $project: {
                fileKey: 0,
                salesData: 0,
                reviewStats: 0,
              },
            },
          ],
        },
      },
    ])
    .toArray();

  const totalProducts = aggResult?.totalCount?.[0]?.count ?? 0;
  const products = aggResult?.products ?? [];

  return {
    products,
    pagination: {
      currentPage,
      totalPages: Math.ceil(totalProducts / perPage),
      totalProducts,
      limit: perPage,
    },
  };
};


export const getPublicProductById = async (productId: string) => {
  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const products = await getProductCollection()
    .aggregate([
      {
        $match: {
          _id: new ObjectId(productId),
          status: "approved",
        },
      },
      {
        $lookup: {
          from: "user",
          let: { sellerId: "$sellerId" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: [
                    "$_id",
                    { $toObjectId: "$$sellerId" },
                  ],
                },
              },
            },
            {
              $project: {
                name: 1,
              },
            },
          ],
          as: "seller",
        },
      },
      {
        $unwind: {
          path: "$seller",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          fileKey: 0,
        },
      },
    ])
    .toArray();

  return products[0] ?? null;
};

export const downloadProduct = async (
  productId: string,
  buyerId: string
) => {
  if (!ObjectId.isValid(productId) || !ObjectId.isValid(buyerId)) {
    throw new Error("Invalid product or buyer ID");
  }

  if (!bucketName) {
    throw new Error("Supabase bucket name is missing");
  }

  const product = await getProductCollection().findOne({
    _id: new ObjectId(productId),
    status: "approved",
  });

  if (!product) {
    throw new Error("Product not found");
  }

  const order = await getDB().collection("orders").findOne({
    buyerId,
    paymentStatus: "paid",
    "items.productId": productId,
  });

  if (!order) {
    throw new Error("You have not purchased this product");
  }

  const { data, error } = await supabase.storage
    .from(bucketName)
    .createSignedUrl(product.fileKey, 300);

  if (error || !data) {
    throw new Error(error?.message || "Failed to generate download link");
  }

  return {
    downloadUrl: data.signedUrl,
  };
};



// Get featured creators
export const getFeaturedCreators = async () => {
  const creators = await getProductCollection()
    .aggregate([
      // Only approved products
      {
        $match: {
          status: "approved",
        },
      },

      // Group products by seller
      {
        $group: {
          _id: "$sellerId",
          totalProducts: {
            $sum: 1,
          },
        },
      },

      // Highest product count first
      {
        $sort: {
          totalProducts: -1,
        },
      },

      // Show only top 4 creators
      {
        $limit: 4,
      },

      // Get seller information
      {
        $lookup: {
          from: "user",
          let: {
            sellerId: "$_id",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: [
                    "$_id",
                    { $toObjectId: "$$sellerId" },
                  ],
                },
              },
            },
            {
              $project: {
                name: 1,
                image: 1,
              },
            },
          ],
          as: "seller",
        },
      },

      // Convert seller array to object
      {
        $unwind: "$seller",
      },

      // Final response
      {
        $project: {
          _id: 1,
          name: "$seller.name",
          image: "$seller.image",
          totalProducts: 1,
        },
      },
    ])
    .toArray();

  return creators;
};
