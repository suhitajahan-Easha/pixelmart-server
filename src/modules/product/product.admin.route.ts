import { Router } from "express";

import {
  getAllProductsController,
  updateProductStatusController,
  archiveProductController,
  deleteAdminProductController,
} from "./product.controller.ts";

const router = Router();

// Get all products
router.get("/", getAllProductsController);

// Admin approve or reject product
router.patch("/:productId/status", updateProductStatusController);

// Admin archive product
router.patch("/:productId/archive", archiveProductController);

// Admin permanently delete product
router.delete("/:productId", deleteAdminProductController);

export default router;