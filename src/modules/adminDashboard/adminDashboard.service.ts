import userModel from "../user/user.model.ts";
import { getProductCollection } from "../product/product.model.ts";
import orderModel from "../order/order.model.ts";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const getDashboardStatistics = async () => {
  const [userStats, productStats, orderStats] = await Promise.all([
    userModel()
      .aggregate([
        {
          $facet: {
            totalUsers: [{ $count: "count" }],
            sellers: [{ $match: { role: "seller" } }, { $count: "count" }],
            buyers: [
              {
                $match: {
                  $or: [{ role: "buyer" }, { role: { $exists: false } }],
                },
              },
              { $count: "count" },
            ],
            monthlyRegistrations: [
              { $match: { createdAt: { $type: "date" } } },
              {
                $group: {
                  _id: {
                    year: { $year: "$createdAt" },
                    month: { $month: "$createdAt" },
                  },
                  count: { $sum: 1 },
                },
              },
              { $sort: { "_id.year": 1, "_id.month": 1 } },
              { $limit: 12 },
            ],
          },
        },
      ])
      .toArray(),

    getProductCollection()
      .aggregate([
        {
          $facet: {
            totalProducts: [{ $count: "count" }],
            pending: [{ $match: { status: "pending" } }, { $count: "count" }],
            approved: [{ $match: { status: "approved" } }, { $count: "count" }],
            rejected: [{ $match: { status: "rejected" } }, { $count: "count" }],
            archived: [{ $match: { status: "archived" } }, { $count: "count" }],
            categoryDistribution: [
              { $match: { status: "approved" } },
              {
                $group: {
                  _id: "$category",
                  count: { $sum: 1 },
                },
              },
              { $sort: { count: -1 } },
            ],
          },
        },
      ])
      .toArray(),

    orderModel()
      .aggregate([
        {
          $facet: {
            totalOrders: [{ $count: "count" }],
            verifiedRevenue: [
              { $match: { paymentStatus: "paid" } },
              {
                $group: {
                  _id: null,
                  revenue: { $sum: "$totalAmount" },
                },
              },
            ],
            monthlyOrders: [
              { $match: { paymentStatus: "paid", createdAt: { $type: "date" } } },
              {
                $group: {
                  _id: {
                    year: { $year: "$createdAt" },
                    month: { $month: "$createdAt" },
                  },
                  sales: { $sum: 1 },
                  revenue: { $sum: "$totalAmount" },
                },
              },
              { $sort: { "_id.year": 1, "_id.month": 1 } },
              { $limit: 12 },
            ],
          },
        },
      ])
      .toArray(),
  ]);

  const users = userStats[0] ?? {};
  const products = productStats[0] ?? {};
  const orders = orderStats[0] ?? {};

  const monthlyOrdersRaw = (orders.monthlyOrders ?? []) as {
    _id: { year: number; month: number };
    sales: number;
    revenue: number;
  }[];

  const monthlyRegistrationsRaw = (users.monthlyRegistrations ?? []) as {
    _id: { year: number; month: number };
    count: number;
  }[];

  const categoryDistributionRaw = (products.categoryDistribution ?? []) as {
    _id: string | null;
    count: number;
  }[];

  return {
    users: {
      totalUsers: users.totalUsers?.[0]?.count ?? 0,
      totalSellers: users.sellers?.[0]?.count ?? 0,
      totalBuyers: users.buyers?.[0]?.count ?? 0,
    },
    products: {
      totalProducts: products.totalProducts?.[0]?.count ?? 0,
      pendingProducts: products.pending?.[0]?.count ?? 0,
      approvedProducts: products.approved?.[0]?.count ?? 0,
      rejectedProducts: products.rejected?.[0]?.count ?? 0,
      archivedProducts: products.archived?.[0]?.count ?? 0,
    },
    orders: {
      totalOrders: orders.totalOrders?.[0]?.count ?? 0,
      verifiedGrossRevenue: Number(
        (orders.verifiedRevenue?.[0]?.revenue ?? 0).toFixed(2)
      ),
    },
    charts: {
      monthlySalesAndRevenue: monthlyOrdersRaw.map((entry) => ({
        label: `${MONTH_NAMES[(entry._id.month - 1) % 12]} ${entry._id.year}`,
        sales: entry.sales,
        revenue: Number(entry.revenue.toFixed(2)),
      })),
      userRegistrations: monthlyRegistrationsRaw.map((entry) => ({
        label: `${MONTH_NAMES[(entry._id.month - 1) % 12]} ${entry._id.year}`,
        users: entry.count,
      })),
      categoryDistribution: categoryDistributionRaw.map((entry) => ({
        category: entry._id || "Uncategorized",
        count: entry.count,
      })),
    },
  };
};
