
import type { Request, Response } from "express";
import orderService from "./order.service.ts";

const createOrder = async (req: Request, res: Response) => {
  try {
    const { buyerId, items } = req.body;

    if (!buyerId || !Array.isArray(items)) {
      return res.status(400).json({
        success: false,
        message: "Buyer ID and order items are required",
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

export default {
  createOrder,
};
