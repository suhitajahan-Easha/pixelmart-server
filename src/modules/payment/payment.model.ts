import type { Collection } from "mongodb";
import { getDB } from "../../config/db.ts";
import type { IPayment } from "./payment.interface.ts";

const paymentModel = (): Collection<IPayment> => {
  return getDB().collection<IPayment>("payments");
};

export default paymentModel;