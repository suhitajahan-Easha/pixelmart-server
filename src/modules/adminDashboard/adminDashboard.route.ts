
import { Router } from "express";
import { getDashboardStatisticsController } from "./adminDashboard.controller.ts";
import { verifyToken } from "../../middlewares/auth.middleware.ts";
import { verifyRole } from "../../middlewares/role.middleware.ts";

const router = Router();

router.use(verifyToken, verifyRole("admin"));

router.get("/statistics", getDashboardStatisticsController);

export default router;
