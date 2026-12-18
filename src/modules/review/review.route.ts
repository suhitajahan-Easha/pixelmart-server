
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
} from "./review.controller.ts";

const router = Router();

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

// Public rating summary
router.get(
  "/product/:productId/summary",
  getProductRatingSummaryController
);

export default router;
