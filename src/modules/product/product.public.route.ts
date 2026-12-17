
import { Router } from "express";
import { getPublicProductsController } from "./product.controller.ts";

const router = Router();

router.get("/", getPublicProductsController);

export default router;
