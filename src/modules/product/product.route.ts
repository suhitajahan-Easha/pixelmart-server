
//before jwt
// import { Router } from "express";
// import { createProductController,getSellerProductsController, updateSellerProductController, 
//   deleteSellerProductController,   updateProductStatusController, getPublicProductsController,} from "./product.controller.ts";

// import { upload } from "../../middlewares/upload.middleware.ts";

// const router = Router();

// router.post(
//   "/",
//   upload.single("productFile"),
//   createProductController
// );




// router.get("/:sellerId", getSellerProductsController);

// // Update seller product
// router.patch("/:productId", updateSellerProductController);

// // Permanently delete seller product
// router.delete("/:productId", deleteSellerProductController);
// // router.get("/", getPublicProductsController);


// export default router;


////after jwt 
import { Router } from "express";
import {
  createProductController,
  getSellerProductsController,
  updateSellerProductController,
  deleteSellerProductController,
} from "./product.controller.ts";

import { upload } from "../../middlewares/upload.middleware.ts";
import { verifyToken } from "../../middlewares/auth.middleware.ts";
import { verifyRole } from "../../middlewares/role.middleware.ts";

const router = Router();

// Protect all seller product routes
router.use(verifyToken, verifyRole("seller"));

// Create product
router.post("/", upload.single("productFile"), createProductController);

// Get logged-in seller's products
router.get("/my", getSellerProductsController);

// Update seller product
router.patch("/:productId", updateSellerProductController);

// Delete seller product
router.delete("/:productId", deleteSellerProductController);

export default router;