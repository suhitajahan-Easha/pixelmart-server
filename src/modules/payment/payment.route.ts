import { Router } from "express";
import paymentController from "./payment.controller.ts";

const router = Router();

router.post("/create-checkout-session", paymentController.createCheckoutSession);
router.post("/verify-checkout-session", paymentController.verifyCheckoutSession);

// Admin payment route
router.get("/admin/all", paymentController.getAllPayments);

export default router;