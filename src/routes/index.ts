import { Router } from "express";

import userRouter from "../modules/user/user.route.ts";
import productRoutes from "../modules/product/product.route.ts";

const router = Router();


router.use("/admin/users", userRouter);
router.use("/seller/products", productRoutes);


export default router;