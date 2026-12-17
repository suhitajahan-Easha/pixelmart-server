import { Router } from "express";
import userController from "./user.controller.ts";

const router = Router();

router.get("/:sellerId", userController.getPublicSellerProfile);

export default router;