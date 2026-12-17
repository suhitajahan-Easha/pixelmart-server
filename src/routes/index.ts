import { Router } from "express";

import userRouter from "../modules/user/user.route.ts";
import productRoutes from "../modules/product/product.route.ts";
import adminProductRoutes from "../modules/product/product.admin.route.ts";

const router = Router();


router.use("/admin/users", userRouter);
router.use("/seller/products", productRoutes);
router.use("/admin/products", adminProductRoutes);


export default router;