import { Router } from "express";
import { verifyToken } from "../../middlewares/auth.middleware.ts";
import { verifyRole } from "../../middlewares/role.middleware.ts";

import {
  getAllProductsController,
  updateProductStatusController,
  archiveProductController,
  deleteAdminProductController,
} from "./product.controller.ts";

const router = Router();

router.use(verifyToken, verifyRole("admin"));

// Get all products
router.get("/", getAllProductsController);

// Admin approve or reject product
router.patch("/:productId/status", updateProductStatusController);

// Admin archive product
router.patch("/:productId/archive", archiveProductController);

// Admin permanently delete product
router.delete("/:productId", deleteAdminProductController);

export default router;