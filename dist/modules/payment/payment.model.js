import { getDB } from "../../config/db.js";
const paymentModel = () => {
    return getDB().collection("payments");
};
export default paymentModel;
