import { Router } from "express";
import orderController from "./order.controller.ts";

const router = Router();

router.post("/", orderController.createOrder);

export default router;