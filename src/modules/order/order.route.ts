import { Router } from "express";
import orderController from "./order.controller.ts";

const router = Router();

router.post("/", orderController.createOrder);
router.post(
  "/check-purchase/:productId",
  orderController.checkProductPurchase
);
router.get("/buyer/:buyerId", orderController.getBuyerOrders);

export default router;