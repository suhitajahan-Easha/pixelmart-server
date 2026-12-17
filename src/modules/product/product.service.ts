
import type { IProduct } from "./product.interface.ts";
import { getProductCollection } from "./product.model.ts";

export const createProduct = async (product: IProduct) => {
  const result = await getProductCollection().insertOne({
    ...product,
    status: "pending",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return result;
};

export const getSellerProducts = async (sellerId: string) => {
  const products = await getProductCollection()
    .find({ sellerId })
    .sort({ createdAt: -1 })
    .toArray();

  return products;
};