import { getDB } from "../../config/db.js";
const orderModel = () => {
    return getDB().collection("orders");
};
export default orderModel;
