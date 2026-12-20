
import type { Request, Response } from "express";
import * as reviewService from "./review.service.ts";

// 1. Buyer creates a review
export const createReviewController = async (
  req: Request,
  res: Response
) => {
  try {
    const buyerId = req.user?.id;
    if (!buyerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const { productId, rating, comment } = req.body;

    const review = await reviewService.createReview(
      buyerId,
      productId,
      Number(rating),
      comment
    );

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully",
      data: review,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create review";

    const status =
      message.includes("Invalid") ||
      message.includes("required") ||
      message.includes("between")
        ? 400
        : message.includes("not found") ||
            message.includes("purchased") ||
            message.includes("already reviewed") ||
            message.includes("own products")
          ? 400
          : 500;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};

// 2. Buyer gets own reviews
export const getBuyerReviewsController = async (
  req: Request,
  res: Response
) => {
  try {
    const buyerId = req.user?.id;
    if (!buyerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const reviews = await reviewService.getBuyerReviews(buyerId);

    return res.status(200).json({
      success: true,
      message: "Buyer reviews retrieved successfully",
      data: reviews,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to get reviews";

    return res.status(message.includes("Invalid") ? 400 : 500).json({
      success: false,
      message,
    });
  }
};

// 3. Buyer updates own review
export const updateBuyerReviewController = async (
  req: Request,
  res: Response
) => {
  try {
    const buyerId = req.user?.id;
    if (!buyerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const reviewId = String(req.params.reviewId);
    const { rating, comment } = req.body;

    const review = await reviewService.updateBuyerReview(
      reviewId,
      buyerId,
      Number(rating),
      comment
    );

    return res.status(200).json({
      success: true,
      message: "Review updated successfully",
      data: review,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update review";

    const status =
      message.includes("Invalid") ||
      message.includes("required") ||
      message.includes("between") ||
      message.includes("not found")
        ? 400
        : 500;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};

// 4. Buyer deletes own review
export const deleteBuyerReviewController = async (
  req: Request,
  res: Response
) => {
  try {
    const buyerId = req.user?.id;
    if (!buyerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const reviewId = String(req.params.reviewId);

    const result = await reviewService.deleteBuyerReview(
      reviewId,
      buyerId
    );

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete review";

    return res.status(message.includes("Invalid") || message.includes("not found") ? 400 : 500).json({
      success: false,
      message,
    });
  }
};

// 5. Seller gets reviews for own products
export const getSellerReviewsController = async (
  req: Request,
  res: Response
) => {
  try {
    const sellerId = req.user?.id;
    if (!sellerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const productId = req.query.productId
      ? String(req.query.productId)
      : undefined;

    const rating = req.query.rating
      ? Number(req.query.rating)
      : undefined;

    const reviews = await reviewService.getSellerReviews(sellerId, {
      productId,
      rating,
    });

    return res.status(200).json({
      success: true,
      message: "Seller reviews retrieved successfully",
      data: reviews,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to get seller reviews";

    const status =
      message.includes("Invalid") ||
      message.includes("does not belong")
        ? 400
        : 500;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};

// 6. Admin gets all reviews
export const getAllReviewsController = async (
  req: Request,
  res: Response
) => {
  try {
    const reviews = await reviewService.getAllReviews();

    return res.status(200).json({
      success: true,
      message: "All reviews retrieved successfully",
      data: reviews,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to get reviews";

    return res.status(500).json({
      success: false,
      message,
    });
  }
};

// 7. Admin removes a review
export const removeReviewController = async (
  req: Request,
  res: Response
) => {
  try {
    const adminId = req.user?.id;
    if (!adminId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const reviewId = String(req.params.reviewId);
    const { reason } = req.body;

    const review = await reviewService.removeReview(
      reviewId,
      adminId,
      reason
    );

    return res.status(200).json({
      success: true,
      message: "Review removed successfully",
      data: review,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to remove review";

    const status =
      message.includes("Invalid") ||
      message.includes("required") ||
      message.includes("not found")
        ? 400
        : 500;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};

// 8. Get one product's rating summary
export const getProductRatingSummaryController = async (
  req: Request,
  res: Response
) => {
  try {
    const productId = String(req.params.productId);

    const summary = await reviewService.getProductRatingSummary(productId);

    return res.status(200).json({
      success: true,
      message: "Product rating summary retrieved successfully",
      data: summary,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to get rating summary";

    return res.status(message.includes("Invalid") ? 400 : 500).json({
      success: false,
      message,
    });
  }
};


// Get latest public reviews for homepage
export const getLatestPublicReviewsController = async (
  req: Request,
  res: Response
) => {
  try {
   const reviews = await reviewService.getLatestPublicReviews();

    return res.status(200).json({
      success: true,
      message: "Latest reviews retrieved successfully",
      data: reviews,
    });
  } catch (error) {
    console.error("Get latest reviews error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve latest reviews",
    });
  }
};

// Get overall public rating summary
export const getOverallRatingSummaryController = async (
  req: Request,
  res: Response
) => {
  try {
    const summary = await reviewService.getOverallRatingSummary();

    return res.status(200).json({
      success: true,
      message: "Overall rating summary retrieved successfully",
      data: summary,
    });
  } catch (error) {
    console.error("Get overall rating summary error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve rating summary",
    });
  }
};

// 12. Get visible reviews for one product
export const getProductReviewsController = async (
  req: Request,
  res: Response
) => {
  try {
    const productId = String(req.params.productId);
    const reviews = await reviewService.getProductReviews(productId);

    return res.status(200).json({
      success: true,
      message: "Product reviews retrieved successfully",
      data: reviews,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to get product reviews";

    return res.status(message.includes("Invalid") ? 400 : 500).json({
      success: false,
      message,
    });
  }
};