import { Router } from "express";
import orderController from "./order.controller.ts";
import { verifyToken } from "../../middlewares/auth.middleware.ts";
import { verifyRole } from "../../middlewares/role.middleware.ts";

const router = Router();

// Buyer routes
router.post("/", verifyToken, verifyRole("buyer"), orderController.createOrder);
router.post(
  "/check-purchase/:productId",
  verifyToken,
  verifyRole("buyer"),
  orderController.checkProductPurchase
);
router.get(
  "/buyer/:buyerId",
  verifyToken,
  verifyRole("buyer"),
  orderController.getBuyerOrders
);
router.get(
  "/buyer/:buyerId/overview",
  verifyToken,
  verifyRole("buyer"),
  orderController.getBuyerOverview
);

// Admin routes
router.get(
  "/admin/all",
  verifyToken,
  verifyRole("admin"),
  orderController.getAllOrders
);

// Seller routes
router.get(
  "/seller/sales",
  verifyToken,
  verifyRole("seller"),
  orderController.getSellerSales
);
router.get(
  "/seller/earnings",
  verifyToken,
  verifyRole("seller"),
  orderController.getSellerEarnings
);
router.get(
  "/seller/overview",
  verifyToken,
  verifyRole("seller"),
  orderController.getSellerOverview
);

export default router;