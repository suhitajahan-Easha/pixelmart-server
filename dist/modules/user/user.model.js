import { getDB } from "../../config/db.js";
const userModel = () => getDB().collection("user");
export default userModel;
