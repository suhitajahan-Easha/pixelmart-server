import { getDB } from "../../config/db.js";
export const getSellerApplicationCollection = () => {
    return getDB().collection("sellerApplications");
};
