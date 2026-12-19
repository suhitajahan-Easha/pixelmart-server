import userService from "./user.service.js";
const getAllUsers = async (req, res) => {
    try {
        const users = await userService.getAllUsers();
        res.status(200).json({
            success: true,
            message: "Users retrieved successfully",
            data: users,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve users",
        });
    }
};
const getUserById = async (req, res) => {
    try {
        const id = req.params.id;
        if (typeof id !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        const user = await userService.getUserById(id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }
        res.status(200).json({
            success: true,
            message: "User retrieved successfully",
            data: user,
        });
    }
    catch (error) {
        res.status(400).json({
            success: false,
            message: "Failed to retrieve user",
        });
    }
};
const changeUserRole = async (req, res) => {
    try {
        const id = req.params.id;
        const { role } = req.body;
        if (typeof id !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        const allowedRoles = ["buyer", "seller", "admin"];
        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid role",
            });
        }
        const updatedUser = await userService.changeUserRole(id, role);
        res.status(200).json({
            success: true,
            message: "User role updated successfully",
            data: updatedUser,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update user role";
        const statusCode = message === "User not found" ? 404 :
            message === "Invalid user ID" ? 400 :
                message === "Cannot demote the last active admin" ? 409 : 500;
        res.status(statusCode).json({
            success: false,
            message,
        });
    }
};
const blockUser = async (req, res) => {
    try {
        const id = req.params.id;
        if (typeof id !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        const result = await userService.blockUser(id);
        res.status(200).json({
            success: true,
            message: "User blocked successfully",
            data: result,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Failed to block user";
        const statusCode = message === "Invalid user ID" ? 400 :
            message === "User not found" ? 404 :
                message === "Cannot block the last active admin" ? 409 : 500;
        res.status(statusCode).json({
            success: false,
            message,
        });
    }
};
const unblockUser = async (req, res) => {
    try {
        const id = req.params.id;
        if (typeof id !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        const result = await userService.unblockUser(id);
        res.status(200).json({
            success: true,
            message: "User unblocked successfully",
            data: result,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Failed to unblock user";
        const statusCode = message === "Invalid user ID" ? 400 :
            message === "User not found" ? 404 : 500;
        res.status(statusCode).json({
            success: false,
            message,
        });
    }
};
const getPublicSellerProfile = async (req, res) => {
    try {
        const sellerId = req.params.sellerId;
        if (typeof sellerId !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid seller ID",
            });
        }
        const profile = await userService.getPublicSellerProfile(sellerId);
        res.status(200).json({
            success: true,
            message: "Seller profile retrieved successfully",
            data: profile,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Failed to retrieve seller profile";
        const statusCode = message === "Invalid seller ID" ? 400 :
            message === "Seller not found" ? 404 : 500;
        res.status(statusCode).json({
            success: false,
            message,
        });
    }
};
export default {
    getAllUsers,
    getUserById,
    changeUserRole,
    blockUser,
    unblockUser,
    getPublicSellerProfile,
};
