import { Router } from "express";
import paymentController from "./payment.controller.ts";
import { verifyToken } from "../../middlewares/auth.middleware.ts";
import { verifyRole } from "../../middlewares/role.middleware.ts";

const router = Router();

router.post(
  "/create-checkout-session",
  verifyToken,
  verifyRole("buyer"),
  paymentController.createCheckoutSession
);
router.post(
  "/verify-checkout-session",
  verifyToken,
  verifyRole("buyer"),
  paymentController.verifyCheckoutSession
);

// Admin payment route
router.get(
  "/admin/all",
  verifyToken,
  verifyRole("admin"),
  paymentController.getAllPayments
);

export default router;