
import { Router } from "express";
import {
  createReviewController,
  getBuyerReviewsController,
  updateBuyerReviewController,
  deleteBuyerReviewController,
  getSellerReviewsController,
  getAllReviewsController,
  removeReviewController,
  getProductRatingSummaryController,
  getProductReviewsController,
   getLatestPublicReviewsController,
   getOverallRatingSummaryController,
} from "./review.controller.ts";

const router = Router();

// Public homepage reviews
router.get("/public/latest", getLatestPublicReviewsController);
// Public overall rating summary
router.get("/public/summary", getOverallRatingSummaryController);
// Buyer routes
router.post("/", createReviewController);
router.get("/buyer/:buyerId", getBuyerReviewsController);
router.patch("/:reviewId", updateBuyerReviewController);
router.delete("/:reviewId", deleteBuyerReviewController);

// Seller routes
router.get("/seller/:sellerId", getSellerReviewsController);

// Admin routes
router.get("/admin/all", getAllReviewsController);
router.patch("/admin/:reviewId/remove", removeReviewController);

// Public rating summary & reviews
router.get(
  "/product/:productId/summary",
  getProductRatingSummaryController
);
router.get("/product/:productId", getProductReviewsController);

export default router;
