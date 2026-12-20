
import type { Request, Response } from "express";
import orderService from "./order.service.ts";

const createOrder = async (req: Request, res: Response) => {
  try {
    const buyerId = req.user?.id;
    const { items } = req.body;

    if (!buyerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!Array.isArray(items)) {
      return res.status(400).json({
        success: false,
        message: "Order items are required",
      });
    }

    const order = await orderService.createOrder(buyerId, items);

    res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: order,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create order";

    const statusCode =
      message === "Invalid buyer ID" ||
      message === "Invalid product ID" ||
      message === "Invalid product quantity" ||
      message === "Your cart is empty"
        ? 400
        : message === "Product not found or unavailable"
          ? 404
          : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

const checkProductPurchase = async (req: Request, res: Response) => {
  try {
    const productId = String(req.params.productId);
    const buyerId = req.user?.id;

    if (!buyerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const purchased = await orderService.hasPurchasedProduct(
      productId,
      buyerId
    );

    res.status(200).json({
      success: true,
      message: "Purchase status checked successfully",
      data: { purchased },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to check purchase";

    res.status(message === "Invalid product or buyer ID" ? 400 : 500).json({
      success: false,
      message,
    });
  }
};

const getBuyerOrders = async (req: Request, res: Response) => {
  try {
    const buyerId = req.user?.id;
    if (!buyerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const orders = await orderService.getBuyerOrders(buyerId);

    res.status(200).json({
      success: true,
      message: "Buyer orders retrieved successfully",
      data: orders,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to get buyer orders";

    res.status(message === "Invalid buyer ID" ? 400 : 500).json({
      success: false,
      message,
    });
  }
};

// Admin: Get all orders
const getAllOrders = async (req: Request, res: Response) => {
  try {
    const search = String(req.query.search || "");
    const status = String(req.query.status || "");

    const orders = await orderService.getAllOrders(search, status);

    res.status(200).json({
      success: true,
      message: "All orders retrieved successfully",
      data: orders,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to get orders";

    res.status(500).json({
      success: false,
      message,
    });
  }
};

// Seller: Get sales
const getSellerSales = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user?.id;
    if (!sellerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const sales = await orderService.getSellerSales(sellerId);

    res.status(200).json({
      success: true,
      message: "Seller sales retrieved successfully",
      data: sales,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to get seller sales";

    res.status(message === "Invalid seller ID" ? 400 : 500).json({
      success: false,
      message,
    });
  }
};

// Seller: Get earnings
const getSellerEarnings = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user?.id;
    if (!sellerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const earnings = await orderService.getSellerEarnings(sellerId);

    res.status(200).json({
      success: true,
      message: "Seller earnings retrieved successfully",
      data: earnings,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to get seller earnings";

    res.status(message === "Invalid seller ID" ? 400 : 500).json({
      success: false,
      message,
    });
  }
};


// Seller: Get overview
const getSellerOverview = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user?.id;
    if (!sellerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const overview = await orderService.getSellerOverview(sellerId);

    res.status(200).json({
      success: true,
      message: "Seller overview retrieved successfully",
      data: overview,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to get seller overview";

    res.status(message === "Invalid seller ID" ? 400 : 500).json({
      success: false,
      message,
    });
  }
};


// Buyer: Get overview
const getBuyerOverview = async (req: Request, res: Response) => {
  try {
    const buyerId = req.user?.id;
    if (!buyerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const overview = await orderService.getBuyerOverview(buyerId);

    res.status(200).json({
      success: true,
      message: "Buyer overview retrieved successfully",
      data: overview,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to get buyer overview";

    res.status(message === "Invalid buyer ID" ? 400 : 500).json({
      success: false,
      message,
    });
  }
};


export default {
  createOrder,
  checkProductPurchase,
  getBuyerOrders,
   getAllOrders,
  getSellerSales,
  getSellerEarnings,
  getSellerOverview,
  getBuyerOverview,
};
