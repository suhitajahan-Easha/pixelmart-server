import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";
import { createSellerApplication, getMySellerApplication, getAllSellerApplications, approveSellerApplication, rejectSellerApplication, } from "./sellerApplication.service.js";
// Check active admin
const checkAdmin = async (adminId) => {
    if (!ObjectId.isValid(adminId)) {
        return false;
    }
    const admin = await getDB().collection("user").findOne({
        _id: new ObjectId(adminId),
        role: "admin",
        status: "active",
    });
    return !!admin;
};
// POST /seller-applications
export const createSellerApplicationController = async (req, res) => {
    try {
        const { userId, storeName, storeDescription } = req.body;
        if (typeof userId !== "string" ||
            !ObjectId.isValid(userId) ||
            typeof storeName !== "string" ||
            !storeName.trim() ||
            typeof storeDescription !== "string" ||
            !storeDescription.trim()) {
            return res.status(400).json({
                success: false,
                message: "Valid user ID, store name and description are required",
            });
        }
        const application = await createSellerApplication(userId, {
            storeName,
            storeDescription,
        });
        return res.status(201).json({
            success: true,
            message: "Seller application submitted successfully",
            data: application,
        });
    }
    catch (error) {
        return res.status(400).json({
            success: false,
            message: error instanceof Error ? error.message : "Application failed",
        });
    }
};
// GET /seller-applications/:userId
export const getMySellerApplicationController = async (req, res) => {
    try {
        const userId = String(req.params.userId ?? "");
        if (!ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }
        const application = await getMySellerApplication(userId);
        return res.status(200).json({
            success: true,
            message: "Application retrieved successfully",
            data: application,
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: error instanceof Error ? error.message : "Something went wrong",
        });
    }
};
// GET /seller-applications?adminId=...
export const getAllSellerApplicationsController = async (req, res) => {
    try {
        const adminId = String(req.query.adminId ?? "");
        if (!adminId || !(await checkAdmin(adminId))) {
            return res.status(403).json({
                success: false,
                message: "Only active admins can view applications",
            });
        }
        const applications = await getAllSellerApplications();
        return res.status(200).json({
            success: true,
            message: "Seller applications retrieved successfully",
            data: applications,
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: error instanceof Error ? error.message : "Something went wrong",
        });
    }
};
// PATCH /seller-applications/:applicationId/approve
export const approveSellerApplicationController = async (req, res) => {
    try {
        const { adminId } = req.body;
        const applicationId = String(req.params.applicationId ?? "");
        if (typeof adminId !== "string" ||
            !(await checkAdmin(adminId))) {
            return res.status(403).json({
                success: false,
                message: "Only active admins can approve applications",
            });
        }
        if (!ObjectId.isValid(applicationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application ID",
            });
        }
        const result = await approveSellerApplication(applicationId);
        return res.status(200).json({
            success: true,
            message: result.message,
            data: null,
        });
    }
    catch (error) {
        return res.status(400).json({
            success: false,
            message: error instanceof Error ? error.message : "Approval failed",
        });
    }
};
// PATCH /seller-applications/:applicationId/reject
export const rejectSellerApplicationController = async (req, res) => {
    try {
        const { adminId, rejectionReason } = req.body;
        const applicationId = String(req.params.applicationId ?? "");
        if (typeof adminId !== "string" ||
            !(await checkAdmin(adminId))) {
            return res.status(403).json({
                success: false,
                message: "Only active admins can reject applications",
            });
        }
        if (!ObjectId.isValid(applicationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application ID",
            });
        }
        if (typeof rejectionReason !== "string" ||
            !rejectionReason.trim()) {
            return res.status(400).json({
                success: false,
                message: "Rejection reason is required",
            });
        }
        const result = await rejectSellerApplication(applicationId, rejectionReason);
        return res.status(200).json({
            success: true,
            message: result.message,
            data: null,
        });
    }
    catch (error) {
        return res.status(400).json({
            success: false,
            message: error instanceof Error ? error.message : "Rejection failed",
        });
    }
};
