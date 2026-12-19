import { getDashboardStatistics } from "./adminDashboard.service.js";
export const getDashboardStatisticsController = async (req, res) => {
    try {
        const result = await getDashboardStatistics();
        res.status(200).json({
            success: true,
            message: "Dashboard statistics retrieved successfully",
            data: result,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error instanceof Error
                ? error.message
                : "Failed to retrieve dashboard statistics",
        });
    }
};
