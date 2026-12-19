import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";
import { getSellerApplicationCollection } from "./sellerApplication.model.js";
// Submit application
export const createSellerApplication = async (userId, applicationData) => {
    const users = getDB().collection("user");
    if (!ObjectId.isValid(userId)) {
        throw new Error("Invalid user ID");
    }
    const user = await users.findOne({
        _id: new ObjectId(userId),
    });
    if (!user)
        throw new Error("User not found");
    if (user.role !== "buyer") {
        throw new Error("Only buyers can apply to become sellers");
    }
    if (user.status === "blocked") {
        throw new Error("Your account is blocked");
    }
    const applications = getSellerApplicationCollection();
    const existingApplication = await applications.findOne({
        userId,
        status: { $in: ["pending", "approved"] },
    });
    if (existingApplication) {
        throw new Error("You already have an active application");
    }
    const newApplication = {
        userId,
        storeName: applicationData.storeName.trim(),
        storeDescription: applicationData.storeDescription.trim(),
        status: "pending",
        createdAt: new Date(),
        updatedAt: new Date(),
    };
    const result = await applications.insertOne(newApplication);
    return { _id: result.insertedId, ...newApplication };
};
// Get own application
export const getMySellerApplication = async (userId) => {
    return getSellerApplicationCollection().findOne({ userId }, { sort: { createdAt: -1 } });
};
// Admin: Get all applications with applicant information
export const getAllSellerApplications = async () => {
    return getSellerApplicationCollection()
        .aggregate([
        {
            $lookup: {
                from: "user",
                let: { applicantId: "$userId" },
                pipeline: [
                    {
                        $match: {
                            $expr: {
                                $eq: ["$_id", { $toObjectId: "$$applicantId" }],
                            },
                        },
                    },
                    {
                        $project: {
                            name: 1,
                            email: 1,
                        },
                    },
                ],
                as: "applicant",
            },
        },
        {
            $unwind: {
                path: "$applicant",
                preserveNullAndEmptyArrays: true,
            },
        },
        {
            $sort: { createdAt: -1 },
        },
    ])
        .toArray();
};
// Admin: Approve application
export const approveSellerApplication = async (applicationId) => {
    if (!ObjectId.isValid(applicationId)) {
        throw new Error("Invalid application ID");
    }
    const applications = getSellerApplicationCollection();
    const application = await applications.findOne({
        _id: new ObjectId(applicationId),
    });
    if (!application)
        throw new Error("Application not found");
    if (application.status !== "pending") {
        throw new Error("Only pending applications can be approved");
    }
    const users = getDB().collection("user");
    const user = await users.findOne({
        _id: new ObjectId(String(application.userId)),
    });
    if (!user)
        throw new Error("Applicant not found");
    if (user.role !== "buyer") {
        throw new Error("Applicant is no longer a buyer");
    }
    if (user.status === "blocked") {
        throw new Error("Blocked users cannot become sellers");
    }
    await users.updateOne({ _id: application.userId }, { $set: { role: "seller" } });
    await applications.updateOne({ _id: new ObjectId(applicationId) }, {
        $set: {
            status: "approved",
            updatedAt: new Date(),
        },
        $unset: { rejectionReason: "" },
    });
    return { message: "Seller application approved successfully" };
};
// Admin: Reject application
export const rejectSellerApplication = async (applicationId, rejectionReason) => {
    if (!ObjectId.isValid(applicationId)) {
        throw new Error("Invalid application ID");
    }
    const applications = getSellerApplicationCollection();
    const application = await applications.findOne({
        _id: new ObjectId(applicationId),
    });
    if (!application)
        throw new Error("Application not found");
    if (application.status !== "pending") {
        throw new Error("Only pending applications can be rejected");
    }
    await applications.updateOne({ _id: new ObjectId(applicationId) }, {
        $set: {
            status: "rejected",
            rejectionReason: rejectionReason.trim(),
            updatedAt: new Date(),
        },
    });
    return { message: "Seller application rejected successfully" };
};
