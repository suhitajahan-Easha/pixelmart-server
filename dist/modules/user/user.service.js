import { ObjectId } from "mongodb";
import userModel from "./user.model.js";
import { getProductCollection } from "../product/product.model.js";
const getAllUsers = async () => {
    const users = await userModel()
        .find({}, {
        projection: {
            name: 1,
            email: 1,
            role: 1,
            status: 1,
            createdAt: 1,
        },
    })
        .sort({ createdAt: -1 })
        .toArray();
    return users.map((user) => ({
        ...user,
        role: user.role ?? "buyer",
        status: user.status ?? "active",
    }));
};
const getUserById = async (id) => {
    if (!ObjectId.isValid(id)) {
        throw new Error("Invalid user ID");
    }
    const userCollection = userModel();
    ;
    return await userCollection.findOne({ _id: new ObjectId(id) }, {
        projection: {
            name: 1,
            email: 1,
            role: 1,
            status: 1,
            createdAt: 1,
        },
    });
};
const changeUserRole = async (id, role) => {
    if (!ObjectId.isValid(id)) {
        throw new Error("Invalid user ID");
    }
    const userCollection = userModel();
    const userId = new ObjectId(id);
    const user = await userCollection.findOne({ _id: userId });
    if (!user) {
        throw new Error("User not found");
    }
    // Prevent demoting the last active admin
    if (user.role === "admin" && role !== "admin") {
        const activeAdmins = await userCollection.countDocuments({
            role: "admin",
            status: { $ne: "blocked" },
        });
        if (activeAdmins <= 1) {
            throw new Error("Cannot demote the last active admin");
        }
    }
    await userCollection.updateOne({ _id: userId }, { $set: { role } });
    return await getUserById(id);
};
const blockUser = async (id) => {
    if (!ObjectId.isValid(id)) {
        throw new Error("Invalid user ID");
    }
    const userCollection = userModel();
    const userId = new ObjectId(id);
    const user = await userCollection.findOne({ _id: userId });
    if (!user) {
        throw new Error("User not found");
    }
    if (user.role === "admin" && user.status !== "blocked") {
        const activeAdmins = await userCollection.countDocuments({
            role: "admin",
            status: { $ne: "blocked" },
        });
        if (activeAdmins <= 1) {
            throw new Error("Cannot block the last active admin");
        }
    }
    await userCollection.updateOne({ _id: userId }, { $set: { status: "blocked" } });
    return await getUserById(id);
};
const unblockUser = async (id) => {
    if (!ObjectId.isValid(id)) {
        throw new Error("Invalid user ID");
    }
    const userCollection = userModel();
    const userId = new ObjectId(id);
    const user = await userCollection.findOne({ _id: userId });
    if (!user) {
        throw new Error("User not found");
    }
    await userCollection.updateOne({ _id: userId }, { $set: { status: "active" } });
    return await getUserById(id);
};
const getPublicSellerProfile = async (sellerId) => {
    if (!ObjectId.isValid(sellerId)) {
        throw new Error("Invalid seller ID");
    }
    const seller = await userModel().findOne({
        _id: new ObjectId(sellerId),
        role: "seller",
        status: { $ne: "blocked" },
    }, {
        projection: {
            name: 1,
        },
    });
    if (!seller) {
        throw new Error("Seller not found");
    }
    const products = await getProductCollection()
        .aggregate([
        {
            $match: {
                sellerId,
                status: "approved",
            },
        },
        {
            $lookup: {
                from: "user",
                let: { sellerObjectId: { $toObjectId: "$sellerId" } },
                pipeline: [
                    {
                        $match: {
                            $expr: { $eq: ["$_id", "$$sellerObjectId"] },
                        },
                    },
                    {
                        $project: {
                            name: 1,
                        },
                    },
                ],
                as: "seller",
            },
        },
        {
            $unwind: {
                path: "$seller",
                preserveNullAndEmptyArrays: true,
            },
        },
        {
            $project: {
                fileKey: 0,
            },
        },
        {
            $sort: {
                createdAt: -1,
            },
        },
    ])
        .toArray();
    return {
        seller,
        totalProducts: products.length,
        products,
    };
};
export default {
    getAllUsers,
    getUserById,
    changeUserRole,
    blockUser,
    unblockUser,
    getPublicSellerProfile,
};
