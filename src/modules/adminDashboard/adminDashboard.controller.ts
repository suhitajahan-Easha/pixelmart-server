
import type { Request, Response } from "express";
import { getDashboardStatistics } from "./adminDashboard.service.ts";

export const getDashboardStatisticsController = async (
  req: Request,
  res: Response
) => {
  try {
    const result = await getDashboardStatistics();

    res.status(200).json({
      success: true,
      message: "Dashboard statistics retrieved successfully",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to retrieve dashboard statistics",
    });
  }
};
