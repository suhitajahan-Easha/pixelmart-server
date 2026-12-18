
import { Router } from "express";
import { getPublicProductsController,getPublicProductByIdController,downloadProductController, } from "./product.controller.ts";

const router = Router();

router.get("/", getPublicProductsController);
router.get("/:productId", getPublicProductByIdController);
router.post("/:productId/download", downloadProductController);

export default router;
