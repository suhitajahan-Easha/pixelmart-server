import { Router } from "express";
import orderController from "./order.controller.ts";

const router = Router();

// Buyer routes
router.post("/", orderController.createOrder);
router.post("/check-purchase/:productId", orderController.checkProductPurchase);
router.get("/buyer/:buyerId", orderController.getBuyerOrders);
router.get("/buyer/:buyerId/overview", orderController.getBuyerOverview);

// Admin routes
router.get("/admin/all", orderController.getAllOrders);

// Seller routes
router.get("/seller/:sellerId/sales", orderController.getSellerSales);
router.get("/seller/:sellerId/earnings", orderController.getSellerEarnings);
router.get("/seller/:sellerId/overview", orderController.getSellerOverview);

export default router;