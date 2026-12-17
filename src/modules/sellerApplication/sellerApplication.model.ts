
import { getDB } from "../../config/db.ts";

export const getSellerApplicationCollection = () => {
  return getDB().collection("sellerApplications");
};
