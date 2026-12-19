import { Router } from "express";

import userRouter from "../modules/user/user.route.ts";
import productRoutes from "../modules/product/product.route.ts";
import adminProductRoutes from "../modules/product/product.admin.route.ts";
import sellerApplicationRoutes from "../modules/sellerApplication/sellerApplication.route.ts";
import publicProductRoutes from "../modules/product/product.public.route.ts";
import adminDashboardRoutes from "../modules/adminDashboard/adminDashboard.route.ts";
import userPublicRouter from "../modules/user/user.public.route.ts";
import orderRouter from "../modules/order/order.route.ts";
import paymentRouter from "../modules/payment/payment.route.ts";
import reviewRoutes from "../modules/review/review.route.ts";
import chatRoutes from "../modules/chat/chat.route.ts";


const router = Router();


router.use("/admin/users", userRouter);
router.use("/seller/products", productRoutes);
router.use("/admin/products", adminProductRoutes);
router.use("/seller-applications", sellerApplicationRoutes);
router.use("/products", publicProductRoutes);
router.use("/admin/dashboard", adminDashboardRoutes);
router.use("/sellers", userPublicRouter);
router.use("/orders", orderRouter);
router.use("/payments", paymentRouter);
router.use("/reviews", reviewRoutes);
router.use("/chat", chatRoutes);

export default router;