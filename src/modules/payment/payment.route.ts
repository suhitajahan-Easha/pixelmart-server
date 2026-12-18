import { Router } from "express";
import paymentController from "./payment.controller.ts";

const router = Router();

router.post("/create-checkout-session", paymentController.createCheckoutSession);
router.post("/verify-checkout-session", paymentController.verifyCheckoutSession);

export default router;