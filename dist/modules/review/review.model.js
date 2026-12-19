import { Collection } from "mongodb";
import { getDB } from "../../config/db.js";
export const reviewModel = () => {
    return getDB().collection("reviews");
};
export const createReviewIndexes = async () => {
    const collection = reviewModel();
    await collection.createIndex({ buyerId: 1, productId: 1 }, { unique: true, name: "unique_buyer_product_review" });
    await collection.createIndex({ productId: 1, status: 1 }, { name: "product_reviews_index" });
    await collection.createIndex({ buyerId: 1, createdAt: -1 }, { name: "buyer_reviews_index" });
    await collection.createIndex({ status: 1, createdAt: -1 }, { name: "admin_reviews_index" });
};
