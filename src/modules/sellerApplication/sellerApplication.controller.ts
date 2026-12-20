
import type { Request, Response } from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.ts";

import {
  createSellerApplication,
  getMySellerApplication,
  getAllSellerApplications,
  approveSellerApplication,
  rejectSellerApplication,
} from "./sellerApplication.service.ts";

// Check active admin
const checkAdmin = async (adminId: string) => {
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
export const createSellerApplicationController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const { storeName, storeDescription } = req.body;

    if (
      !ObjectId.isValid(userId) ||
      typeof storeName !== "string" ||
      !storeName.trim() ||
      typeof storeDescription !== "string" ||
      !storeDescription.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Store name and description are required",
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
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Application failed",
    });
  }
};

// GET /seller-applications/:userId
export const getMySellerApplicationController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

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
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
    });
  }
};

// GET /seller-applications
export const getAllSellerApplicationsController = async (
  req: Request,
  res: Response
) => {
  try {
    const applications = await getAllSellerApplications();

    return res.status(200).json({
      success: true,
      message: "Seller applications retrieved successfully",
      data: applications,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
    });
  }
};

// PATCH /seller-applications/:applicationId/approve
export const approveSellerApplicationController = async (
  req: Request,
  res: Response
) => {
  try {
    const applicationId = String(req.params.applicationId ?? "");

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
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Approval failed",
    });
  }
};

// PATCH /seller-applications/:applicationId/reject
export const rejectSellerApplicationController = async (
  req: Request,
  res: Response
) => {
  try {
    const { rejectionReason } = req.body;
    const applicationId = String(req.params.applicationId ?? "");

    if (!ObjectId.isValid(applicationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID",
      });
    }

    if (
      typeof rejectionReason !== "string" ||
      !rejectionReason.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Rejection reason is required",
      });
    }

    const result = await rejectSellerApplication(
      applicationId,
      rejectionReason
    );

    return res.status(200).json({
      success: true,
      message: result.message,
      data: null,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Rejection failed",
    });
  }
};
