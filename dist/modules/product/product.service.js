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
import { getProductCollection } from "./product.model.js";
import { supabase } from "../../config/supabase.js";
import { getDB } from "../../config/db.js";
const bucketName = process.env.SUPABASE_BUCKET_NAME;
export const createProduct = async (product) => {
    const result = await getProductCollection().insertOne({
        ...product,
        status: "pending",
        createdAt: new Date(),
        updatedAt: new Date(),
    });
    return result;
};
export const getSellerProducts = async (sellerId) => {
    const products = await getProductCollection()
        .find({ sellerId })
        .sort({ createdAt: -1 })
        .toArray();
    return products;
};
// Update seller's own product
export const updateSellerProduct = async (productId, sellerId, updateData) => {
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
    const filteredData = {};
    for (const field of allowedFields) {
        if (field in updateData) {
            filteredData[field] = updateData[field];
        }
    }
    if (Object.keys(filteredData).length === 0) {
        throw new Error("No valid fields provided for update");
    }
    const result = await getProductCollection().updateOne({
        _id: new ObjectId(productId),
        sellerId,
    }, {
        $set: {
            ...filteredData,
            status: "pending",
            rejectionReason: "",
            updatedAt: new Date(),
        },
    });
    return result;
};
// Permanently delete seller's own product
export const deleteSellerProduct = async (productId, sellerId) => {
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
export const updateProductStatus = async (productId, status, rejectionReason) => {
    if (!ObjectId.isValid(productId)) {
        throw new Error("Invalid product ID");
    }
    const result = await getProductCollection().updateOne({ _id: new ObjectId(productId) }, {
        $set: {
            status,
            rejectionReason: status === "rejected" ? rejectionReason : "",
            updatedAt: new Date(),
        },
    });
    return result;
};
// Archive product by admin
export const archiveProduct = async (productId) => {
    if (!ObjectId.isValid(productId)) {
        throw new Error("Invalid product ID");
    }
    const result = await getProductCollection().updateOne({ _id: new ObjectId(productId) }, {
        $set: {
            status: "archived",
            updatedAt: new Date(),
        },
    });
    return result;
};
// Get all products for admin
export const getAllProducts = async () => {
    const products = await getProductCollection()
        .find({})
        .sort({ createdAt: -1 })
        .toArray();
    return products;
};
// Permanently delete product by admin
export const deleteAdminProduct = async (productId) => {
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
export const getPublicProducts = async (filters) => {
    const { search, category, minPrice, maxPrice, fileType, sort = "newest", page = 1, limit = 8, } = filters;
    const query = {
        status: "approved",
    };
    // Search by product name and description
    if (search) {
        query.$or = [
            { name: { $regex: search, $options: "i" } },
            { description: { $regex: search, $options: "i" } },
        ];
    }
    // Category filter (case-insensitive)
    if (category) {
        query.category = {
            $regex: `^${category}$`,
            $options: "i",
        };
    }
    // File type filter
    if (fileType) {
        query.fileType = fileType;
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
    let sortOption = {
        createdAt: -1,
    };
    if (sort === "price_asc") {
        sortOption = { sellingPrice: 1 };
    }
    else if (sort === "price_desc") {
        sortOption = { sellingPrice: -1 };
    }
    else if (sort === "popular") {
        sortOption = { totalSales: -1, createdAt: -1 };
    }
    const collection = getProductCollection();
    const currentPage = Math.max(1, page);
    const perPage = Math.min(50, Math.max(1, limit));
    const skip = (currentPage - 1) * perPage;
    // Get total matching products
    const totalProducts = await collection.countDocuments(query);
    // Build aggregation pipeline
    const pipeline = [
        { $match: query },
        {
            $addFields: {
                sellingPrice: {
                    $ifNull: ["$discountPrice", "$regularPrice"],
                },
            },
        },
    ];
    // Calculate total sales only for popular sorting
    if (sort === "popular") {
        pipeline.push({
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
        }, {
            $addFields: {
                totalSales: {
                    $ifNull: [
                        { $arrayElemAt: ["$salesData.totalSales", 0] },
                        0,
                    ],
                },
            },
        });
    }
    // Sorting, pagination and seller information
    pipeline.push({
        $sort: sortOption,
    }, {
        $skip: skip,
    }, {
        $limit: perPage,
    }, {
        $lookup: {
            from: "user",
            let: {
                sellerId: "$sellerId",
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
                    },
                },
            ],
            as: "seller",
        },
    }, {
        $unwind: {
            path: "$seller",
            preserveNullAndEmptyArrays: true,
        },
    }, {
        $project: {
            fileKey: 0,
            salesData: 0,
        },
    });
    const products = await collection.aggregate(pipeline).toArray();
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
export const getPublicProductById = async (productId) => {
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
export const downloadProduct = async (productId, buyerId) => {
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
