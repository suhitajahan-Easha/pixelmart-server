import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";
import { reviewModel } from "./review.model.js";
// Helper: Get reviews with product and reviewer information
const getReviewsWithDetails = async (match, limit) => {
    return reviewModel()
        .aggregate([
        { $match: match },
        {
            $addFields: {
                productObjectId: { $toObjectId: "$productId" },
                buyerObjectId: { $toObjectId: "$buyerId" },
            },
        },
        {
            $lookup: {
                from: "products",
                localField: "productObjectId",
                foreignField: "_id",
                as: "product",
            },
        },
        {
            $lookup: {
                from: "user",
                localField: "buyerObjectId",
                foreignField: "_id",
                as: "buyer",
            },
        },
        {
            $unwind: {
                path: "$product",
                preserveNullAndEmptyArrays: true,
            },
        },
        {
            $unwind: {
                path: "$buyer",
                preserveNullAndEmptyArrays: true,
            },
        },
        {
            $project: {
                productObjectId: 0,
                buyerObjectId: 0,
                "product.fileKey": 0,
                "buyer.email": 0,
            },
        },
        { $sort: { createdAt: -1 } }, ...(limit ? [{ $limit: limit }] : []),
    ])
        .toArray();
};
// 1. Create review
export const createReview = async (buyerId, productId, rating, comment) => {
    if (!ObjectId.isValid(buyerId) || !ObjectId.isValid(productId)) {
        throw new Error("Invalid buyer or product ID");
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new Error("Rating must be between 1 and 5");
    }
    if (!comment.trim()) {
        throw new Error("Review comment is required");
    }
    const product = await getDB().collection("products").findOne({
        _id: new ObjectId(productId),
        status: "approved",
    });
    if (!product) {
        throw new Error("Product not found");
    }
    if (product.sellerId === buyerId) {
        throw new Error("Sellers cannot review their own products");
    }
    const order = await getDB().collection("orders").findOne({
        buyerId,
        paymentStatus: "paid",
        "items.productId": productId,
    });
    if (!order) {
        throw new Error("You can only review successfully purchased products");
    }
    const existingReview = await reviewModel().findOne({
        buyerId,
        productId,
    });
    if (existingReview) {
        throw new Error("You have already reviewed this product");
    }
    const review = {
        buyerId,
        productId,
        rating,
        comment: comment.trim(),
        status: "visible",
        createdAt: new Date(),
        updatedAt: new Date(),
    };
    const result = await reviewModel().insertOne(review);
    return {
        _id: result.insertedId,
        ...review,
    };
};
// 2. Get buyer's reviews
export const getBuyerReviews = async (buyerId) => {
    if (!ObjectId.isValid(buyerId)) {
        throw new Error("Invalid buyer ID");
    }
    return getReviewsWithDetails({ buyerId });
};
// 3. Update buyer's own review
export const updateBuyerReview = async (reviewId, buyerId, rating, comment) => {
    if (!ObjectId.isValid(reviewId) || !ObjectId.isValid(buyerId)) {
        throw new Error("Invalid review or buyer ID");
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new Error("Rating must be between 1 and 5");
    }
    if (!comment.trim()) {
        throw new Error("Review comment is required");
    }
    const result = await reviewModel().updateOne({
        _id: new ObjectId(reviewId),
        buyerId,
        status: "visible",
    }, {
        $set: {
            rating,
            comment: comment.trim(),
            updatedAt: new Date(),
        },
    });
    if (result.matchedCount === 0) {
        throw new Error("Review not found or you cannot update this review");
    }
    return reviewModel().findOne({ _id: new ObjectId(reviewId) });
};
// 4. Delete buyer's own review
export const deleteBuyerReview = async (reviewId, buyerId) => {
    if (!ObjectId.isValid(reviewId) || !ObjectId.isValid(buyerId)) {
        throw new Error("Invalid review or buyer ID");
    }
    const result = await reviewModel().deleteOne({
        _id: new ObjectId(reviewId),
        buyerId,
    });
    if (result.deletedCount === 0) {
        throw new Error("Review not found or you cannot delete this review");
    }
    return { deleted: true };
};
// 5. Get seller's product reviews with filters
export const getSellerReviews = async (sellerId, filters) => {
    if (!ObjectId.isValid(sellerId)) {
        throw new Error("Invalid seller ID");
    }
    const products = await getDB()
        .collection("products")
        .find({ sellerId }, { projection: { _id: 1 } })
        .toArray();
    const productIds = products.map((product) => product._id.toString());
    if (filters.productId) {
        if (!ObjectId.isValid(filters.productId)) {
            throw new Error("Invalid product ID");
        }
        if (!productIds.includes(filters.productId)) {
            throw new Error("Product does not belong to this seller");
        }
    }
    const match = {
        productId: filters.productId
            ? filters.productId
            : { $in: productIds },
        status: "visible",
    };
    if (filters.rating !== undefined) {
        if (!Number.isInteger(filters.rating) ||
            filters.rating < 1 ||
            filters.rating > 5) {
            throw new Error("Rating must be between 1 and 5");
        }
        match.rating = filters.rating;
    }
    return getReviewsWithDetails(match);
};
// 6. Get all reviews for Admin
export const getAllReviews = async () => {
    return getReviewsWithDetails({});
};
// 7. Admin removes a review with moderation reason
export const removeReview = async (reviewId, adminId, reason) => {
    if (!ObjectId.isValid(reviewId) || !ObjectId.isValid(adminId)) {
        throw new Error("Invalid review or admin ID");
    }
    if (!reason.trim()) {
        throw new Error("Moderation reason is required");
    }
    const result = await reviewModel().updateOne({
        _id: new ObjectId(reviewId),
        status: "visible",
    }, {
        $set: {
            status: "removed",
            moderationReason: reason.trim(),
            moderatedBy: adminId,
            moderatedAt: new Date(),
            updatedAt: new Date(),
        },
    });
    if (result.matchedCount === 0) {
        throw new Error("Review not found or already removed");
    }
    return reviewModel().findOne({ _id: new ObjectId(reviewId) });
};
// 8. Get one product's rating summary
export const getProductRatingSummary = async (productId) => {
    if (!ObjectId.isValid(productId)) {
        throw new Error("Invalid product ID");
    }
    const result = await reviewModel()
        .aggregate([
        {
            $match: {
                productId,
                status: "visible",
            },
        },
        {
            $group: {
                _id: "$rating",
                count: { $sum: 1 },
            },
        },
    ])
        .toArray();
    const ratingDistribution = {
        "5": 0,
        "4": 0,
        "3": 0,
        "2": 0,
        "1": 0,
    };
    let totalReviews = 0;
    let totalRating = 0;
    result.forEach((item) => {
        const rating = Number(item._id);
        const count = item.count;
        ratingDistribution[String(rating)] = count;
        totalReviews += count;
        totalRating += rating * count;
    });
    return {
        averageRating: totalReviews > 0
            ? Number((totalRating / totalReviews).toFixed(2))
            : 0,
        totalReviews,
        ratingDistribution,
    };
};
// 9. Get rating summaries for multiple products
export const getProductRatingSummaries = async (productIds) => {
    const validProductIds = productIds.filter((id) => ObjectId.isValid(id));
    if (validProductIds.length === 0) {
        return {};
    }
    const result = await reviewModel()
        .aggregate([
        {
            $match: {
                productId: { $in: validProductIds },
                status: "visible",
            },
        },
        {
            $group: {
                _id: {
                    productId: "$productId",
                    rating: "$rating",
                },
                count: { $sum: 1 },
            },
        },
    ])
        .toArray();
    const summaries = {};
    validProductIds.forEach((productId) => {
        summaries[productId] = {
            averageRating: 0,
            totalReviews: 0,
            ratingDistribution: {
                "5": 0,
                "4": 0,
                "3": 0,
                "2": 0,
                "1": 0,
            },
        };
    });
    result.forEach((item) => {
        const productId = item._id.productId;
        const rating = Number(item._id.rating);
        const count = item.count;
        const summary = summaries[productId];
        if (summary) {
            summary.ratingDistribution[String(rating)] = count;
            summary.totalReviews += count;
            summary.averageRating += rating * count;
        }
    });
    Object.values(summaries).forEach((summary) => {
        summary.averageRating =
            summary.totalReviews > 0
                ? Number((summary.averageRating / summary.totalReviews).toFixed(2))
                : 0;
    });
    return summaries;
};
// 10. Get latest reviews for homepage
export const getLatestPublicReviews = async () => {
    return getReviewsWithDetails({ status: "visible" }, 4);
};
// 11. Get overall public rating summary
export const getOverallRatingSummary = async () => {
    const result = await reviewModel()
        .aggregate([
        {
            $match: {
                status: "visible",
            },
        },
        {
            $group: {
                _id: "$rating",
                count: { $sum: 1 },
            },
        },
    ])
        .toArray();
    const ratingDistribution = {
        "5": 0,
        "4": 0,
        "3": 0,
        "2": 0,
        "1": 0,
    };
    let totalReviews = 0;
    let totalRating = 0;
    result.forEach((item) => {
        const rating = Number(item._id);
        const count = item.count;
        ratingDistribution[String(rating)] = count;
        totalReviews += count;
        totalRating += rating * count;
    });
    return {
        averageRating: totalReviews > 0
            ? Number((totalRating / totalReviews).toFixed(2))
            : 0,
        totalReviews,
        ratingDistribution,
    };
};
