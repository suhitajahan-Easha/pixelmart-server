
import { Router } from "express";
import { getPublicProductsController,getPublicProductByIdController, } from "./product.controller.ts";

const router = Router();

router.get("/", getPublicProductsController);
router.get("/:productId", getPublicProductByIdController);

export default router;
