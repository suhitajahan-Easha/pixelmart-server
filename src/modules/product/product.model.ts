import { Collection } from "mongodb";
import { getDB } from "../../config/db.ts";
import type { IProduct } from "./product.interface.ts";


export const getProductCollection = (): Collection<IProduct> => {
  return getDB().collection<IProduct>("products");
};


