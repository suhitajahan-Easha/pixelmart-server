import { MongoClient } from "mongodb";
import dotenv from "dotenv";
import { createProductIndexes } from "../modules/product/product.model.js";
import { createReviewIndexes } from "../modules/review/review.model.js";
dotenv.config();
const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME;
if (!uri || !dbName) {
    throw new Error("MongoDB environment variables are missing");
}
const client = new MongoClient(uri);
let db;
// const connectDB = async () => {
//   try {
//     await client.connect();
//     db = client.db(dbName);
//     const collections = await db.listCollections().toArray();
//     console.log(
//       "Collections:",
//       collections.map((collection) => collection.name),
//     );
//     console.log("MongoDB connected successfully!");
//   } catch (error) {
//     console.error("MongoDB connection failed:", error);
//     process.exit(1);
//   }
// };
const connectDB = async () => {
    try {
        await client.connect();
        db = client.db(dbName);
        // Create product indexes
        await createProductIndexes();
        await createReviewIndexes();
        const collections = await db.listCollections().toArray();
        console.log("Collections:", collections.map((collection) => collection.name));
        console.log("MongoDB connected successfully!");
        console.log("Product indexes created successfully!");
    }
    catch (error) {
        console.error("MongoDB connection failed:", error);
        process.exit(1);
    }
};
const getDB = () => {
    if (!db) {
        throw new Error("Database is not connected yet");
    }
    return db;
};
export { connectDB, getDB };
