
import { getDB } from "../../config/db.ts";
import type { Collection } from "mongodb";
import type { IOrder } from "./order.interface.ts";

const orderModel = (): Collection<IOrder> => {
  return getDB().collection<IOrder>("orders");
};

export default orderModel;
