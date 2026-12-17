export type ProductStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "archived";

export interface IProduct {
  name: string;
  category: string;
  shortDescription: string;
  description: string;

  thumbnail: string;
  previewImages: string[];

  fileKey: string;
  fileType: string;
  fileSize: number;

  regularPrice: number;
  discountPrice?: number;

  tags: string[];

  sellerId: string;
  status: ProductStatus;
  createdAt?: Date;
  updatedAt?: Date;
  rejectionReason?: string;
}