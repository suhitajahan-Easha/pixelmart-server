import { Router } from "express";
import { createProductController,getSellerProductsController, updateSellerProductController, 
  deleteSellerProductController,   updateProductStatusController, getPublicProductsController,} from "./product.controller.ts";

import { upload } from "../../middlewares/upload.middleware.ts";

const router = Router();

router.post(
  "/",
  upload.single("productFile"),
  createProductController
);




router.get("/:sellerId", getSellerProductsController);

// Update seller product
router.patch("/:productId", updateSellerProductController);

// Permanently delete seller product
router.delete("/:productId", deleteSellerProductController);
router.get("/", getPublicProductsController);


export default router;