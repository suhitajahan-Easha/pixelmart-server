
import { Router } from "express";
import { getPublicProductsController,getPublicProductByIdController,downloadProductController, getFeaturedCreatorsController, } from "./product.controller.ts";
import { verifyToken } from "../../middlewares/auth.middleware.ts";
import { verifyRole } from "../../middlewares/role.middleware.ts";

const router = Router();

router.get("/", getPublicProductsController);
router.get("/featured-creators", getFeaturedCreatorsController);
router.get("/:productId", getPublicProductByIdController);
router.post(
  "/:productId/download",
  verifyToken,
  verifyRole("buyer"),
  downloadProductController
);

export default router;
