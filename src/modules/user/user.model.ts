import { getDB } from "../../config/db.ts";

const userModel = () => getDB().collection("user");

export default userModel;