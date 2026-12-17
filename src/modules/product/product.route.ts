import { Router } from "express";
import { createProductController,getSellerProductsController, } from "./product.controller.ts";

import { upload } from "../../middlewares/upload.middleware.ts";

const router = Router();

router.post(
  "/",
  upload.single("productFile"),
  createProductController
);
router.get("/:sellerId", getSellerProductsController);

export default router;