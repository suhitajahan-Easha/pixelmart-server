
export type PaymentStatus = "pending" | "paid" | "failed";

export type OrderStatus = "pending" | "completed" | "cancelled";

export interface IOrderItem {
  productId: string;
  sellerId: string;
  productName: string;
  thumbnail: string;
  quantity: number;
  regularPrice: number;
  discountPrice: number;
  subtotal: number;
  discount: number;
  finalPrice: number;
}

export interface IOrder {
  buyerId: string;
  items: IOrderItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
}
