
import type { Request, Response } from "express";
import { ObjectId } from "mongodb";
import path from "path";


import { getDB } from "../../config/db.ts";
import { supabase } from "../../config/supabase.ts";
import { uploadFile } from "../../utils/uploadfile.ts";
import { createProduct, getPublicProducts, getSellerProducts,updateSellerProduct,deleteSellerProduct,updateProductStatus,getAllProducts,
  archiveProduct, deleteAdminProduct,getPublicProductById,downloadProduct, getFeaturedCreators, } from "./product.service.ts";

const bucketName = process.env.SUPABASE_BUCKET_NAME;

const allowedExtensions = [
  ".zip",
  ".rar",
  ".pdf",
  ".psd",
  ".fig",
  ".ai",
  ".sketch",
  ".html",
  ".css",
  ".js",
  ".ts",
];

///seller create product before jwt
// export const createProductController = async (
//   req: Request,
//   res: Response
// ) => {
//   let uploadedFileKey: string | null = null;

//   try {
//     const {
//       name,
//       category,
//       shortDescription,
//       description,
//       thumbnail,
//       previewImages,
//       regularPrice,
//       discountPrice,
//       tags,
//       sellerId,
//     } = req.body;

//     // 1. Required field validation
//     if (
//       !name?.trim() ||
//       !category?.trim() ||
//       !shortDescription?.trim() ||
//       !description?.trim() ||
//       !thumbnail?.trim() ||
//       !previewImages ||
//       !regularPrice ||
//       !tags ||
//       !sellerId
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Please provide all required product information",
//       });
//     }

//     // 2. Validate seller ID
//     if (!ObjectId.isValid(sellerId)) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid seller ID",
//       });
//     }

//     const seller = await getDB().collection("user").findOne({
//       _id: new ObjectId(sellerId),
//       role: "seller",
//       status: { $ne: "blocked" },
//     });

//     if (!seller) {
//       return res.status(403).json({
//         success: false,
//         message: "Only active sellers can submit products",
//       });
//     }

//     // 3. Parse and validate arrays
//     let parsedPreviewImages: string[];
//     let parsedTags: string[];

//     try {
//       parsedPreviewImages = JSON.parse(previewImages);
//       parsedTags = JSON.parse(tags);
//     } catch {
//       return res.status(400).json({
//         success: false,
//         message: "Preview images and tags must be valid JSON arrays",
//       });
//     }

//     if (
//       !Array.isArray(parsedPreviewImages) ||
//       !Array.isArray(parsedTags) ||
//       !parsedPreviewImages.every((item) => typeof item === "string" && item.trim()) ||
//       !parsedTags.every((item) => typeof item === "string" && item.trim())
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Preview images and tags must contain valid text values",
//       });
//     }

//     if (
//       parsedPreviewImages.length === 0 ||
//       parsedPreviewImages.length > 5
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Please provide between 1 and 5 preview images",
//       });
//     }

//     // 4. Validate prices
//     const price = Number(regularPrice);
//     const discount = discountPrice ? Number(discountPrice) : undefined;

//     if (!Number.isFinite(price) || price <= 0) {
//       return res.status(400).json({
//         success: false,
//         message: "Regular price must be greater than zero",
//       });
//     }

//     if (
//       discount !== undefined &&
//       (!Number.isFinite(discount) || discount <= 0 || discount >= price)
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Discount price must be positive and lower than regular price",
//       });
//     }

//     // 5. Validate product file
//     if (!req.file) {
//       return res.status(400).json({
//         success: false,
//         message: "Product file is required",
//       });
//     }

//     const extension = path.extname(req.file.originalname).toLowerCase();

//     if (!allowedExtensions.includes(extension)) {
//       return res.status(400).json({
//         success: false,
//         message: "Unsupported product file type",
//       });
//     }

//     // 6. Upload file to private Supabase Storage
//     uploadedFileKey = await uploadFile(req.file);

//     // 7. Prepare product data
//     const product = {
//       name: name.trim(),
//       category: category.trim(),
//       shortDescription: shortDescription.trim(),
//       description: description.trim(),
//       thumbnail: thumbnail.trim(),
//       previewImages: parsedPreviewImages,
//       fileKey: uploadedFileKey,
//       fileType: extension.replace(".", ""),
//       fileSize: req.file.size,
//       regularPrice: price,
//       discountPrice: discount,
//       tags: parsedTags,
//       sellerId,
//       status: "pending" as const,
//     };

//     // 8. Save product in MongoDB
//     const result = await createProduct(product);

//     return res.status(201).json({
//       success: true,
//       message: "Product submitted for admin approval",
//       data: {
//         productId: result.insertedId,
//         ...product,
//       },
//     });
//   } catch (error) {
//     // 9. Remove uploaded file if MongoDB saving fails
//     if (uploadedFileKey && bucketName) {
//       await supabase.storage
//         .from(bucketName)
//         .remove([uploadedFileKey]);
//     }

//     console.error("Product creation error:", error);

//     return res.status(500).json({
//       success: false,
//       message:
//         error instanceof Error
//           ? error.message
//           : "Failed to create product",
//     });
//   }
// };

//seller create product after jwt 
export const createProductController = async (
  req: Request,
  res: Response
) => {
  let uploadedFileKey: string | null = null;

  try {
    const {
      name,
      category,
      shortDescription,
      description,
      thumbnail,
      previewImages,
      regularPrice,
      discountPrice,
      tags,
    } = req.body;

    const sellerId = req.user!.id;

    if (
      !name?.trim() ||
      !category?.trim() ||
      !shortDescription?.trim() ||
      !description?.trim() ||
      !thumbnail?.trim() ||
      !previewImages ||
      !regularPrice ||
      !tags
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required product information",
      });
    }

    if (!sellerId || !ObjectId.isValid(sellerId)) {
      return res.status(401).json({
        success: false,
        message: "Invalid seller authentication.",
      });
    }

    const seller = await getDB().collection("user").findOne({
      _id: new ObjectId(sellerId),
      role: "seller",
      status: "active",
    });

    if (!seller) {
      return res.status(403).json({
        success: false,
        message: "Only active sellers can submit products",
      });
    }

    let parsedPreviewImages: string[];
    let parsedTags: string[];

    try {
      parsedPreviewImages = JSON.parse(previewImages);
      parsedTags = JSON.parse(tags);
    } catch {
      return res.status(400).json({
        success: false,
        message: "Preview images and tags must be valid JSON arrays",
      });
    }

    if (
      !Array.isArray(parsedPreviewImages) ||
      !Array.isArray(parsedTags) ||
      !parsedPreviewImages.every((item) => typeof item === "string" && item.trim()) ||
      !parsedTags.every((item) => typeof item === "string" && item.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Preview images and tags must contain valid text values",
      });
    }

    if (
      parsedPreviewImages.length === 0 ||
      parsedPreviewImages.length > 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide between 1 and 5 preview images",
      });
    }

    const price = Number(regularPrice);
    const discount = discountPrice ? Number(discountPrice) : undefined;

    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({
        success: false,
        message: "Regular price must be greater than zero",
      });
    }

    if (
      discount !== undefined &&
      (!Number.isFinite(discount) || discount <= 0 || discount >= price)
    ) {
      return res.status(400).json({
        success: false,
        message: "Discount price must be positive and lower than regular price",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Product file is required",
      });
    }

    const extension = path.extname(req.file.originalname).toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported product file type",
      });
    }

    uploadedFileKey = await uploadFile(req.file);

    const product = {
      name: name.trim(),
      category: category.trim(),
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      thumbnail: thumbnail.trim(),
      previewImages: parsedPreviewImages,
      fileKey: uploadedFileKey,
      fileType: extension.replace(".", ""),
      fileSize: req.file.size,
      regularPrice: price,
      discountPrice: discount,
      tags: parsedTags,
      sellerId,
      status: "pending" as const,
    };

    const result = await createProduct(product);

    return res.status(201).json({
      success: true,
      message: "Product submitted for admin approval",
      data: {
        productId: result.insertedId,
        ...product,
      },
    });
  } catch (error) {
    if (uploadedFileKey && bucketName) {
      await supabase.storage.from(bucketName).remove([uploadedFileKey]);
    }

    console.error("Product creation error:", error);

    return res.status(500).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to create product",
    });
  }
};

//get seller product before jwt
// export const getSellerProductsController = async (
//   req: Request,
//   res: Response
// ) => {
//   try {
//     const sellerId = Array.isArray(req.params.sellerId)
//   ? req.params.sellerId[0]
//   : req.params.sellerId;

//     if (!sellerId) {
//       return res.status(400).json({
//         success: false,
//         message: "Seller ID is required",
//       });
//     }

//     const parsedPage = Math.max(1, Number(req.query.page || 1) || 1);
//     const parsedLimit = Math.min(
//       50,
//       Math.max(1, Number(req.query.limit || 8) || 8)
//     );

//     const result = await getSellerProducts(sellerId, parsedPage, parsedLimit);

//     return res.status(200).json({
//       success: true,
//       message: "Seller products fetched successfully",
//       data: result,
//     });
//   } catch (error) {
//     console.error("Get seller products error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch seller products",
//     });
//   }
// };

//get seller product after jwt
export const getSellerProductsController = async (
  req: Request,
  res: Response
) => {
  try {
    const sellerId = req.user?.id;

if (!sellerId) {
  return res.status(401).json({
    success: false,
    message: "Unauthorized! Please login first.",
  });
}

    const parsedPage = Math.max(1, Number(req.query.page || 1) || 1);
    const parsedLimit = Math.min(
      50,
      Math.max(1, Number(req.query.limit || 8) || 8)
    );

    const result = await getSellerProducts(
      sellerId,
      parsedPage,
      parsedLimit
    );

    return res.status(200).json({
      success: true,
      message: "Seller products fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get seller products error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch seller products",
    });
  }
};

// Get all products for admin
export const getAllProductsController = async (
  req: Request,
  res: Response
) => {
  try {
    const { search, status, page, limit } = req.query;

    const parsedPage = Math.max(1, Number(page || 1) || 1);
    const parsedLimit = Math.min(50, Math.max(1, Number(limit || 8) || 8));

    const result = await getAllProducts({
      search: typeof search === "string" ? search.trim() : undefined,
      status: typeof status === "string" ? status : undefined,
      page: parsedPage,
      limit: parsedLimit,
    });

    return res.status(200).json({
      success: true,
      message: "All products fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get all products error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
};
// Update seller product before jwt
// export const updateSellerProductController = async (
//   req: Request,
//   res: Response
// ) => {
//   try {
//     const productId = Array.isArray(req.params.productId)
//       ? req.params.productId[0]
//       : req.params.productId;

//     const { sellerId, ...updateData } = req.body;

//     if (!productId || !sellerId) {
//       return res.status(400).json({
//         success: false,
//         message: "Product ID and seller ID are required",
//       });
//     }

//     const result = await updateSellerProduct(
//       productId,
//       sellerId,
//       updateData
//     );

//     if (result.matchedCount === 0) {
//       return res.status(404).json({
//         success: false,
//         message: "Product not found or you do not own this product",
//       });
//     }

//     return res.status(200).json({
//       success: true,
//       message: "Product updated successfully. It is pending admin approval.",
//       data: result,
//     });
//   } catch (error) {
//     return res.status(500).json({
//       success: false,
//       message:
//         error instanceof Error ? error.message : "Failed to update product",
//     });
//   }
// };

//update seller product after jwt
export const updateSellerProductController = async (
  req: Request,
  res: Response
) => {
  try {
    const productId = Array.isArray(req.params.productId)
      ? req.params.productId[0]
      : req.params.productId;

    const sellerId = req.user?.id;

if (!sellerId) {
  return res.status(401).json({
    success: false,
    message: "Unauthorized! Please login first.",
  });
}

    const updateData = { ...req.body };
    delete updateData.sellerId;

    if (!productId || !ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const result = await updateSellerProduct(
      productId,
      sellerId,
      updateData
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found or you do not own this product",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product updated successfully. It is pending admin approval.",
      data: result,
    });
  } catch (error) {
    console.error("Update seller product error:", error);

    return res.status(500).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to update product",
    });
  }
};

// Delete seller product before jwt 
// export const deleteSellerProductController = async (
//   req: Request,
//   res: Response
// ) => {
//   try {
//     const productId = Array.isArray(req.params.productId)
//       ? req.params.productId[0]
//       : req.params.productId;

//     const sellerId = req.body.sellerId;

//     if (!productId || !sellerId) {
//       return res.status(400).json({
//         success: false,
//         message: "Product ID and seller ID are required",
//       });
//     }

//     await deleteSellerProduct(productId, sellerId);

//     return res.status(200).json({
//       success: true,
//       message: "Product deleted successfully",
//       data: null,
//     });
//   } catch (error) {
//     return res.status(500).json({
//       success: false,
//       message:
//         error instanceof Error ? error.message : "Failed to delete product",
//     });
//   }
// };

//delete seller product after jwt
export const deleteSellerProductController = async (
  req: Request,
  res: Response
) => {
  try {
    const productId = Array.isArray(req.params.productId)
      ? req.params.productId[0]
      : req.params.productId;

    const sellerId = req.user?.id;

    if (!sellerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized! Please login first.",
      });
    }

    if (!productId || !ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const result = await deleteSellerProduct(productId, sellerId);

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found or you do not own this product",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      data: null,
    });
  } catch (error) {
    console.error("Delete seller product error:", error);

    return res.status(500).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to delete product",
    });
  }
};

//admin
export const updateProductStatusController = async (
  req: Request,
  res: Response
) => {
  try {
    const productId = Array.isArray(req.params.productId)
      ? req.params.productId[0]
      : req.params.productId;

    const { status, rejectionReason } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Status is required",
      });
    }

    // Validate product status
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be approved or rejected",
      });
    }

    // Rejection reason is required
    if (status === "rejected" && !rejectionReason?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Rejection reason is required",
      });
    }

    const result = await updateProductStatus(
      productId,
      status,
      rejectionReason?.trim()
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Product ${status} successfully`,
      data: result,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to update product status",
    });
  }
};
// Archive product by admin
export const archiveProductController = async (
  req: Request,
  res: Response
) => {
  try {
    const productId = Array.isArray(req.params.productId)
      ? req.params.productId[0]
      : req.params.productId;

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    const result = await archiveProduct(productId);

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product archived successfully",
      data: result,
    });
  } catch (error) {
    console.error("Archive product error:", error);

    return res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to archive product",
    });
  }
};

// Permanently delete product by admin
export const deleteAdminProductController = async (
  req: Request,
  res: Response
) => {
  try {
    const productId = Array.isArray(req.params.productId)
      ? req.params.productId[0]
      : req.params.productId;

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    const result = await deleteAdminProduct(productId);

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      data: null,
    });
  } catch (error) {
    console.error("Delete product error:", error);

    return res.status(500).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to delete product",
    });
  }
};


export const getPublicProductsController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      minRating,
      fileType,
      sort,
      page,
      limit,
    } = req.query;

    const parsedMinRating =
      minRating !== undefined ? Number(minRating) : undefined;

    if (
      parsedMinRating !== undefined &&
      (!Number.isFinite(parsedMinRating) ||
        parsedMinRating < 0 ||
        parsedMinRating > 5)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid rating filter",
      });
    }

    // Validate price values
    const parsedMinPrice =
      minPrice !== undefined ? Number(minPrice) : undefined;

    const parsedMaxPrice =
      maxPrice !== undefined ? Number(maxPrice) : undefined;

    if (
      (parsedMinPrice !== undefined &&
        (!Number.isFinite(parsedMinPrice) || parsedMinPrice < 0)) ||
      (parsedMaxPrice !== undefined &&
        (!Number.isFinite(parsedMaxPrice) || parsedMaxPrice < 0))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid price range",
      });
    }

    if (
      parsedMinPrice !== undefined &&
      parsedMaxPrice !== undefined &&
      parsedMinPrice > parsedMaxPrice
    ) {
      return res.status(400).json({
        success: false,
        message: "Minimum price cannot exceed maximum price",
      });
    }

    // Validate sorting
    const allowedSorts = [
      "price_asc",
      "price_desc",
      "newest",
      "popular",
    ];

    const sortValue = String(sort || "newest");

    if (!allowedSorts.includes(sortValue)) {
      return res.status(400).json({
        success: false,
        message: "Invalid sorting option",
      });
    }

    // Validate pagination
    const parsedPage = Number(page || 1);
    const parsedLimit = Number(limit || 8);

    if (
      !Number.isInteger(parsedPage) ||
      parsedPage < 1 ||
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination values",
      });
    }

    const result = await getPublicProducts({
      search: typeof search === "string" ? search.trim() : undefined,
      category: typeof category === "string" ? category : undefined,
      minPrice: parsedMinPrice,
      maxPrice: parsedMaxPrice,
      minRating: parsedMinRating,
      fileType: typeof fileType === "string" ? fileType : undefined,
      sort: sortValue as
        | "price_asc"
        | "price_desc"
        | "newest"
        | "popular",
      page: parsedPage,
      limit: parsedLimit,
    });

    return res.status(200).json({
      success: true,
      message: "Public products retrieved successfully",
      data: result,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to retrieve products",
    });
  }
};


export const getPublicProductByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const productId = Array.isArray(req.params.productId)
  ? req.params.productId[0]
  : req.params.productId;

    const product = await getPublicProductById(productId);

    if (!product) {
      res.status(404).json({
        success: false,
        message: "Product not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Product retrieved successfully",
      data: product,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to retrieve product",
    });
  }
};


export const downloadProductController = async (
  req: Request,
  res: Response
) => {
  try {
    const productId = Array.isArray(req.params.productId)
      ? req.params.productId[0]
      : req.params.productId;

    const buyerId = req.user?.id;
    if (!buyerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    const result = await downloadProduct(productId, buyerId);

    return res.status(200).json({
      success: true,
      message: "Download link generated successfully",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to generate download link",
    });
  }
};

// Get featured creators
export const getFeaturedCreatorsController = async (
  req: Request,
  res: Response
) => {
  try {
    const creators = await getFeaturedCreators();

    return res.status(200).json({
      success: true,
      message: "Featured creators retrieved successfully",
      data: creators,
    });
  } catch (error) {
    console.error("Get featured creators error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve featured creators",
    });
  }
};