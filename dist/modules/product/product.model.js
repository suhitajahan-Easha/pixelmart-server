import { Collection } from "mongodb";
import { getDB } from "../../config/db.js";
export const getProductCollection = () => {
    return getDB().collection("products");
};
///idexes 
export const createProductIndexes = async () => {
    const collection = getProductCollection();
    await collection.createIndexes([
        {
            key: { sellerId: 1, createdAt: -1 },
            name: "seller_products_index",
        },
        {
            key: { status: 1, createdAt: -1 },
            name: "product_status_createdAt_index",
        },
        {
            key: { status: 1, category: 1, createdAt: -1 },
            name: "product_category_index",
        },
        {
            key: { status: 1, fileType: 1, createdAt: -1 },
            name: "product_fileType_index",
        },
    ]);
};
