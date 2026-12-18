export type PaymentStatus = "pending" | "paid" | "failed";

export interface IPayment {
  orderId: string;
  buyerId: string;
  transactionId?: string;
  checkoutSessionId: string;
  paymentGateway: "stripe";
  amount: number;
  paymentStatus: PaymentStatus;
  validationDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}