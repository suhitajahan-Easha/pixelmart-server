
export type SellerApplicationStatus =
  | "pending"
  | "approved"
  | "rejected";

export interface ISellerApplication {
  userId: string;
  storeName: string;
  storeDescription: string;
  status: SellerApplicationStatus;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}
