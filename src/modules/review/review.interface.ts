export type ReviewStatus = "visible" | "removed";

export interface IReview {
  productId: string;
  buyerId: string;

  rating: number;
  comment: string;

  status: ReviewStatus;

  moderationReason?: string;
  moderatedBy?: string;
  moderatedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}