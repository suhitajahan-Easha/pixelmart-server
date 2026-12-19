import { Router } from "express";
import { getDashboardStatisticsController } from "./adminDashboard.controller.js";
const router = Router();
router.get("/statistics", getDashboardStatisticsController);
export default router;
