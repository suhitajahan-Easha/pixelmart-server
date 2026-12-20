
import { Router } from "express";
import { verifyToken } from "../../middlewares/auth.middleware.ts";
import { verifyRole } from "../../middlewares/role.middleware.ts";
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
router.post("/", verifyToken, verifyRole("buyer"), createReviewController);
router.get(
  "/buyer/:buyerId",
  verifyToken,
  verifyRole("buyer"),
  getBuyerReviewsController
);
router.patch(
  "/:reviewId",
  verifyToken,
  verifyRole("buyer"),
  updateBuyerReviewController
);
router.delete(
  "/:reviewId",
  verifyToken,
  verifyRole("buyer"),
  deleteBuyerReviewController
);

// Seller routes
router.get(
  "/seller",
  verifyToken,
  verifyRole("seller"),
  getSellerReviewsController
);

// Admin routes
router.get(
  "/admin/all",
  verifyToken,
  verifyRole("admin"),
  getAllReviewsController
);
router.patch(
  "/admin/:reviewId/remove",
  verifyToken,
  verifyRole("admin"),
  removeReviewController
);

// Public rating summary & reviews
router.get(
  "/product/:productId/summary",
  getProductRatingSummaryController
);
router.get("/product/:productId", getProductReviewsController);

export default router;
