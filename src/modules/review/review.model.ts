import { Collection } from "mongodb";
import { getDB } from "../../config/db.ts";
import type { IReview } from "./review.interface.ts";

export const reviewModel = (): Collection<IReview> => {
  return getDB().collection<IReview>("reviews");
};

export const createReviewIndexes = async () => {
  const collection = reviewModel();

  await collection.createIndex(
    { buyerId: 1, productId: 1 },
    { unique: true, name: "unique_buyer_product_review" }
  );

  await collection.createIndex(
    { productId: 1, status: 1 },
    { name: "product_reviews_index" }
  );

  await collection.createIndex(
    { buyerId: 1, createdAt: -1 },
    { name: "buyer_reviews_index" }
  );

  await collection.createIndex(
    { status: 1, createdAt: -1 },
    { name: "admin_reviews_index" }
  );
};