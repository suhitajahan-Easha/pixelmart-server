import { ObjectId } from "mongodb";
import path from "path";
import { getDB } from "../../config/db.js";
import { supabase } from "../../config/supabase.js";
import { uploadFile } from "../../utils/uploadfile.js";
import { createProduct, getPublicProducts, getSellerProducts, updateSellerProduct, deleteSellerProduct, updateProductStatus, getAllProducts, archiveProduct, deleteAdminProduct, getPublicProductById, downloadProduct, getFeaturedCreators, } from "./product.service.js";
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
export const createProductController = async (req, res) => {
    let uploadedFileKey = null;
    try {
        const { name, category, shortDescription, description, thumbnail, previewImages, regularPrice, discountPrice, tags, sellerId, } = req.body;
        // 1. Required field validation
        if (!name?.trim() ||
            !category?.trim() ||
            !shortDescription?.trim() ||
            !description?.trim() ||
            !thumbnail?.trim() ||
            !previewImages ||
            !regularPrice ||
            !tags ||
            !sellerId) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required product information",
            });
        }
        // 2. Validate seller ID
        if (!ObjectId.isValid(sellerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid seller ID",
            });
        }
        const seller = await getDB().collection("user").findOne({
            _id: new ObjectId(sellerId),
            role: "seller",
            status: { $ne: "blocked" },
        });
        if (!seller) {
            return res.status(403).json({
                success: false,
                message: "Only active sellers can submit products",
            });
        }
        // 3. Parse and validate arrays
        let parsedPreviewImages;
        let parsedTags;
        try {
            parsedPreviewImages = JSON.parse(previewImages);
            parsedTags = JSON.parse(tags);
        }
        catch {
            return res.status(400).json({
                success: false,
                message: "Preview images and tags must be valid JSON arrays",
            });
        }
        if (!Array.isArray(parsedPreviewImages) ||
            !Array.isArray(parsedTags) ||
            !parsedPreviewImages.every((item) => typeof item === "string" && item.trim()) ||
            !parsedTags.every((item) => typeof item === "string" && item.trim())) {
            return res.status(400).json({
                success: false,
                message: "Preview images and tags must contain valid text values",
            });
        }
        if (parsedPreviewImages.length === 0 ||
            parsedPreviewImages.length > 5) {
            return res.status(400).json({
                success: false,
                message: "Please provide between 1 and 5 preview images",
            });
        }
        // 4. Validate prices
        const price = Number(regularPrice);
        const discount = discountPrice ? Number(discountPrice) : undefined;
        if (!Number.isFinite(price) || price <= 0) {
            return res.status(400).json({
                success: false,
                message: "Regular price must be greater than zero",
            });
        }
        if (discount !== undefined &&
            (!Number.isFinite(discount) || discount <= 0 || discount >= price)) {
            return res.status(400).json({
                success: false,
                message: "Discount price must be positive and lower than regular price",
            });
        }
        // 5. Validate product file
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
        // 6. Upload file to private Supabase Storage
        uploadedFileKey = await uploadFile(req.file);
        // 7. Prepare product data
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
            status: "pending",
        };
        // 8. Save product in MongoDB
        const result = await createProduct(product);
        return res.status(201).json({
            success: true,
            message: "Product submitted for admin approval",
            data: {
                productId: result.insertedId,
                ...product,
            },
        });
    }
    catch (error) {
        // 9. Remove uploaded file if MongoDB saving fails
        if (uploadedFileKey && bucketName) {
            await supabase.storage
                .from(bucketName)
                .remove([uploadedFileKey]);
        }
        console.error("Product creation error:", error);
        return res.status(500).json({
            success: false,
            message: error instanceof Error
                ? error.message
                : "Failed to create product",
        });
    }
};
export const getSellerProductsController = async (req, res) => {
    try {
        const sellerId = Array.isArray(req.params.sellerId)
            ? req.params.sellerId[0]
            : req.params.sellerId;
        if (!sellerId) {
            return res.status(400).json({
                success: false,
                message: "Seller ID is required",
            });
        }
        const products = await getSellerProducts(sellerId);
        return res.status(200).json({
            success: true,
            message: "Seller products fetched successfully",
            data: products,
        });
    }
    catch (error) {
        console.error("Get seller products error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch seller products",
        });
    }
};
// Get all products for admin
export const getAllProductsController = async (req, res) => {
    try {
        const { userId } = req.query;
        if (!userId || typeof userId !== "string") {
            return res.status(400).json({
                success: false,
                message: "Admin user ID is required",
            });
        }
        if (!ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        const admin = await getDB().collection("user").findOne({
            _id: new ObjectId(userId),
            role: "admin",
            status: "active",
        });
        if (!admin) {
            return res.status(403).json({
                success: false,
                message: "Only active admins can view all products",
            });
        }
        const products = await getAllProducts();
        return res.status(200).json({
            success: true,
            message: "All products fetched successfully",
            data: products,
        });
    }
    catch (error) {
        console.error("Get all products error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch products",
        });
    }
};
// Update seller product
export const updateSellerProductController = async (req, res) => {
    try {
        const productId = Array.isArray(req.params.productId)
            ? req.params.productId[0]
            : req.params.productId;
        const { sellerId, ...updateData } = req.body;
        if (!productId || !sellerId) {
            return res.status(400).json({
                success: false,
                message: "Product ID and seller ID are required",
            });
        }
        const result = await updateSellerProduct(productId, sellerId, updateData);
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
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: error instanceof Error ? error.message : "Failed to update product",
        });
    }
};
// Delete seller product
export const deleteSellerProductController = async (req, res) => {
    try {
        const productId = Array.isArray(req.params.productId)
            ? req.params.productId[0]
            : req.params.productId;
        const sellerId = req.body.sellerId;
        if (!productId || !sellerId) {
            return res.status(400).json({
                success: false,
                message: "Product ID and seller ID are required",
            });
        }
        await deleteSellerProduct(productId, sellerId);
        return res.status(200).json({
            success: true,
            message: "Product deleted successfully",
            data: null,
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: error instanceof Error ? error.message : "Failed to delete product",
        });
    }
};
export const updateProductStatusController = async (req, res) => {
    try {
        const productId = Array.isArray(req.params.productId)
            ? req.params.productId[0]
            : req.params.productId;
        const { userId, status, rejectionReason } = req.body;
        // Check required fields
        if (!userId || !status) {
            return res.status(400).json({
                success: false,
                message: "User ID and status are required",
            });
        }
        // Validate user ID
        if (!ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        // Check admin in MongoDB
        const admin = await getDB().collection("user").findOne({
            _id: new ObjectId(userId),
        });
        if (!admin || admin.role !== "admin" || admin.status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Only active admins can update product status",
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
        const result = await updateProductStatus(productId, status, rejectionReason?.trim());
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
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: error instanceof Error
                ? error.message
                : "Failed to update product status",
        });
    }
};
// Archive product by admin
export const archiveProductController = async (req, res) => {
    try {
        const productId = Array.isArray(req.params.productId)
            ? req.params.productId[0]
            : req.params.productId;
        const { userId } = req.body;
        if (!productId || !userId) {
            return res.status(400).json({
                success: false,
                message: "Product ID and admin user ID are required",
            });
        }
        if (!ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        const admin = await getDB().collection("user").findOne({
            _id: new ObjectId(userId),
            role: "admin",
            status: "active",
        });
        if (!admin) {
            return res.status(403).json({
                success: false,
                message: "Only active admins can archive products",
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
    }
    catch (error) {
        console.error("Archive product error:", error);
        return res.status(500).json({
            success: false,
            message: error instanceof Error
                ? error.message
                : "Failed to archive product",
        });
    }
};
// Permanently delete product by admin
export const deleteAdminProductController = async (req, res) => {
    try {
        const productId = Array.isArray(req.params.productId)
            ? req.params.productId[0]
            : req.params.productId;
        const { userId } = req.body;
        if (!productId || !userId) {
            return res.status(400).json({
                success: false,
                message: "Product ID and admin user ID are required",
            });
        }
        if (!ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        const admin = await getDB().collection("user").findOne({
            _id: new ObjectId(userId),
            role: "admin",
            status: "active",
        });
        if (!admin) {
            return res.status(403).json({
                success: false,
                message: "Only active admins can delete products",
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
    }
    catch (error) {
        console.error("Delete product error:", error);
        return res.status(500).json({
            success: false,
            message: error instanceof Error ? error.message : "Failed to delete product",
        });
    }
};
export const getPublicProductsController = async (req, res) => {
    try {
        const { search, category, minPrice, maxPrice, fileType, sort, page, limit, } = req.query;
        // Validate price values
        const parsedMinPrice = minPrice !== undefined ? Number(minPrice) : undefined;
        const parsedMaxPrice = maxPrice !== undefined ? Number(maxPrice) : undefined;
        if ((parsedMinPrice !== undefined &&
            (!Number.isFinite(parsedMinPrice) || parsedMinPrice < 0)) ||
            (parsedMaxPrice !== undefined &&
                (!Number.isFinite(parsedMaxPrice) || parsedMaxPrice < 0))) {
            return res.status(400).json({
                success: false,
                message: "Invalid price range",
            });
        }
        if (parsedMinPrice !== undefined &&
            parsedMaxPrice !== undefined &&
            parsedMinPrice > parsedMaxPrice) {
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
        if (!Number.isInteger(parsedPage) ||
            parsedPage < 1 ||
            !Number.isInteger(parsedLimit) ||
            parsedLimit < 1 ||
            parsedLimit > 50) {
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
            fileType: typeof fileType === "string" ? fileType : undefined,
            sort: sortValue,
            page: parsedPage,
            limit: parsedLimit,
        });
        return res.status(200).json({
            success: true,
            message: "Public products retrieved successfully",
            data: result,
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: error instanceof Error
                ? error.message
                : "Failed to retrieve products",
        });
    }
};
export const getPublicProductByIdController = async (req, res) => {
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
    }
    catch (error) {
        res.status(400).json({
            success: false,
            message: error instanceof Error
                ? error.message
                : "Failed to retrieve product",
        });
    }
};
export const downloadProductController = async (req, res) => {
    try {
        const productId = Array.isArray(req.params.productId)
            ? req.params.productId[0]
            : req.params.productId;
        const { buyerId } = req.body;
        if (!productId || !buyerId) {
            return res.status(400).json({
                success: false,
                message: "Product ID and buyer ID are required",
            });
        }
        const result = await downloadProduct(productId, buyerId);
        return res.status(200).json({
            success: true,
            message: "Download link generated successfully",
            data: result,
        });
    }
    catch (error) {
        return res.status(400).json({
            success: false,
            message: error instanceof Error
                ? error.message
                : "Failed to generate download link",
        });
    }
};
// Get featured creators
export const getFeaturedCreatorsController = async (req, res) => {
    try {
        const creators = await getFeaturedCreators();
        return res.status(200).json({
            success: true,
            message: "Featured creators retrieved successfully",
            data: creators,
        });
    }
    catch (error) {
        console.error("Get featured creators error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve featured creators",
        });
    }
};
