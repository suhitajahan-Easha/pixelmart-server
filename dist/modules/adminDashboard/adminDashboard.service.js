import userModel from "../user/user.model.js";
import { getProductCollection } from "../product/product.model.js";
export const getDashboardStatistics = async () => {
    const [userStats, productStats] = await Promise.all([
        userModel()
            .aggregate([
            {
                $facet: {
                    totalUsers: [
                        { $count: "count" },
                    ],
                    sellers: [
                        { $match: { role: "seller" } },
                        { $count: "count" },
                    ],
                    buyers: [
                        {
                            $match: {
                                $or: [
                                    { role: "buyer" },
                                    { role: { $exists: false } },
                                ],
                            },
                        },
                        { $count: "count" },
                    ],
                },
            },
        ])
            .toArray(),
        getProductCollection()
            .aggregate([
            {
                $facet: {
                    totalProducts: [
                        { $count: "count" },
                    ],
                    pending: [
                        { $match: { status: "pending" } },
                        { $count: "count" },
                    ],
                    approved: [
                        { $match: { status: "approved" } },
                        { $count: "count" },
                    ],
                    rejected: [
                        { $match: { status: "rejected" } },
                        { $count: "count" },
                    ],
                    archived: [
                        { $match: { status: "archived" } },
                        { $count: "count" },
                    ],
                },
            },
        ])
            .toArray(),
    ]);
    const users = userStats[0];
    const products = productStats[0];
    return {
        users: {
            totalUsers: users.totalUsers[0]?.count ?? 0,
            totalSellers: users.sellers[0]?.count ?? 0,
            totalBuyers: users.buyers[0]?.count ?? 0,
        },
        products: {
            totalProducts: products.totalProducts[0]?.count ?? 0,
            pendingProducts: products.pending[0]?.count ?? 0,
            approvedProducts: products.approved[0]?.count ?? 0,
            rejectedProducts: products.rejected[0]?.count ?? 0,
            archivedProducts: products.archived[0]?.count ?? 0,
        },
    };
};
