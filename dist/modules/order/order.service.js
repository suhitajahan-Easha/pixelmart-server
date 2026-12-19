import { ObjectId } from "mongodb";
import orderModel from "./order.model.js";
import { getProductCollection } from "../product/product.model.js";
import { reviewModel } from "../review/review.model.js";
const createOrder = async (buyerId, requestedItems) => {
    if (!ObjectId.isValid(buyerId)) {
        throw new Error("Invalid buyer ID");
    }
    if (!requestedItems.length) {
        throw new Error("Your cart is empty");
    }
    const items = [];
    for (const requestedItem of requestedItems) {
        if (!ObjectId.isValid(requestedItem.productId)) {
            throw new Error("Invalid product ID");
        }
        if (!Number.isInteger(requestedItem.quantity) ||
            requestedItem.quantity < 1) {
            throw new Error("Invalid product quantity");
        }
        const product = await getProductCollection().findOne({
            _id: new ObjectId(requestedItem.productId),
            status: "approved",
        });
        if (!product) {
            throw new Error("Product not found or unavailable");
        }
        const regularPrice = product.regularPrice;
        const sellingPrice = product.discountPrice != null &&
            product.discountPrice < regularPrice
            ? product.discountPrice
            : regularPrice;
        const subtotal = regularPrice * requestedItem.quantity;
        const finalPrice = sellingPrice * requestedItem.quantity;
        const discount = subtotal - finalPrice;
        items.push({
            productId: requestedItem.productId,
            sellerId: product.sellerId,
            productName: product.name,
            thumbnail: product.thumbnail,
            quantity: requestedItem.quantity,
            regularPrice,
            discountPrice: sellingPrice,
            subtotal,
            discount,
            finalPrice,
        });
    }
    const subtotal = items.reduce((total, item) => total + item.subtotal, 0);
    const discount = items.reduce((total, item) => total + item.discount, 0);
    const totalAmount = subtotal - discount;
    const order = {
        buyerId,
        items,
        subtotal,
        discount,
        totalAmount,
        paymentStatus: "pending",
        orderStatus: "pending",
        createdAt: new Date(),
        updatedAt: new Date(),
    };
    const result = await orderModel().insertOne(order);
    return {
        _id: result.insertedId,
        ...order,
    };
};
export const hasPurchasedProduct = async (productId, buyerId) => {
    if (!ObjectId.isValid(productId) || !ObjectId.isValid(buyerId)) {
        throw new Error("Invalid product or buyer ID");
    }
    const order = await orderModel().findOne({
        buyerId,
        paymentStatus: "paid",
        "items.productId": productId,
    });
    return Boolean(order);
};
export const getBuyerOrders = async (buyerId) => {
    if (!ObjectId.isValid(buyerId)) {
        throw new Error("Invalid buyer ID");
    }
    const orders = await orderModel()
        .aggregate([
        {
            $match: { buyerId },
        },
        {
            $lookup: {
                from: "payments",
                let: { orderId: { $toString: "$_id" } },
                pipeline: [
                    {
                        $match: {
                            $expr: { $eq: ["$orderId", "$$orderId"] },
                        },
                    },
                    {
                        $project: {
                            _id: 0,
                            transactionId: 1,
                            paymentGateway: 1,
                            paymentStatus: 1,
                            validationDate: 1,
                        },
                    },
                ],
                as: "payment",
            },
        },
        {
            $addFields: {
                payment: { $arrayElemAt: ["$payment", 0] },
            },
        },
        {
            $sort: { createdAt: -1 },
        },
    ])
        .toArray();
    return orders;
};
//get all orders admin
export const getAllOrders = async (search, status) => {
    const match = {};
    if (status && ["pending", "completed", "cancelled"].includes(status)) {
        match.orderStatus = status;
    }
    if (search) {
        const searchConditions = [
            { "buyer.email": { $regex: search, $options: "i" } },
        ];
        if (ObjectId.isValid(search)) {
            searchConditions.push({ _id: new ObjectId(search) });
        }
        const orders = await orderModel()
            .aggregate([
            {
                $lookup: {
                    from: "user",
                    let: { buyerId: { $toObjectId: "$buyerId" } },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ["$_id", "$$buyerId"] },
                            },
                        },
                        {
                            $project: {
                                name: 1,
                                email: 1,
                            },
                        },
                    ],
                    as: "buyer",
                },
            },
            { $addFields: { buyer: { $arrayElemAt: ["$buyer", 0] } } },
            { $match: { ...match, $or: searchConditions } },
            { $sort: { createdAt: -1 } },
        ])
            .toArray();
        return orders;
    }
    return orderModel()
        .aggregate([
        {
            $lookup: {
                from: "user",
                let: { buyerId: { $toObjectId: "$buyerId" } },
                pipeline: [
                    {
                        $match: {
                            $expr: { $eq: ["$_id", "$$buyerId"] },
                        },
                    },
                    { $project: { name: 1, email: 1 } },
                ],
                as: "buyer",
            },
        },
        { $addFields: { buyer: { $arrayElemAt: ["$buyer", 0] } } },
        { $match: match },
        { $sort: { createdAt: -1 } },
    ])
        .toArray();
};
export const getSellerSales = async (sellerId) => {
    if (!ObjectId.isValid(sellerId)) {
        throw new Error("Invalid seller ID");
    }
    return orderModel()
        .aggregate([
        { $match: { paymentStatus: "paid" } },
        { $unwind: "$items" },
        { $match: { "items.sellerId": sellerId } },
        {
            $project: {
                _id: 1,
                createdAt: 1,
                orderStatus: 1,
                product: "$items",
                grossSale: "$items.finalPrice",
                commission: {
                    $multiply: ["$items.finalPrice", 0.1],
                },
                netEarnings: {
                    $multiply: ["$items.finalPrice", 0.9],
                },
            },
        },
        { $sort: { createdAt: -1 } },
    ])
        .toArray();
};
export const getSellerEarnings = async (sellerId) => {
    if (!ObjectId.isValid(sellerId)) {
        throw new Error("Invalid seller ID");
    }
    const result = await orderModel()
        .aggregate([
        { $match: { paymentStatus: "paid" } },
        { $unwind: "$items" },
        { $match: { "items.sellerId": sellerId } },
        {
            $group: {
                _id: null,
                totalGrossSales: { $sum: "$items.finalPrice" },
                totalCommission: {
                    $sum: { $multiply: ["$items.finalPrice", 0.1] },
                },
                totalNetEarnings: {
                    $sum: { $multiply: ["$items.finalPrice", 0.9] },
                },
                totalSales: { $sum: 1 },
            },
        },
    ])
        .toArray();
    const history = await getSellerSales(sellerId);
    return {
        summary: result[0] || {
            totalGrossSales: 0,
            totalCommission: 0,
            totalNetEarnings: 0,
            totalSales: 0,
        },
        history,
    };
};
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
const getSellerOverview = async (sellerId) => {
    if (!ObjectId.isValid(sellerId)) {
        throw new Error("Invalid seller ID");
    }
    const [productAgg, orderAgg] = await Promise.all([
        getProductCollection()
            .aggregate([
            { $match: { sellerId } },
            {
                $facet: {
                    total: [{ $count: "count" }],
                    approved: [{ $match: { status: "approved" } }, { $count: "count" }],
                    pending: [{ $match: { status: "pending" } }, { $count: "count" }],
                    rejected: [{ $match: { status: "rejected" } }, { $count: "count" }],
                    products: [
                        {
                            $project: {
                                _id: { $toString: "$_id" },
                                category: 1,
                            },
                        },
                    ],
                },
            },
        ])
            .toArray(),
        orderModel()
            .aggregate([
            { $match: { paymentStatus: "paid", "items.sellerId": sellerId } },
            { $unwind: "$items" },
            { $match: { "items.sellerId": sellerId } },
            {
                $facet: {
                    totals: [
                        {
                            $group: {
                                _id: null,
                                totalSales: { $sum: "$items.quantity" },
                                estimatedEarnings: {
                                    $sum: { $multiply: ["$items.finalPrice", 0.9] },
                                },
                            },
                        },
                    ],
                    monthly: [
                        {
                            $group: {
                                _id: {
                                    year: { $year: "$createdAt" },
                                    month: { $month: "$createdAt" },
                                },
                                sales: { $sum: "$items.quantity" },
                                earnings: {
                                    $sum: { $multiply: ["$items.finalPrice", 0.9] },
                                },
                            },
                        },
                        { $sort: { "_id.year": 1, "_id.month": 1 } },
                        { $limit: 12 },
                    ],
                    bestSelling: [
                        {
                            $group: {
                                _id: "$items.productId",
                                name: { $first: "$items.productName" },
                                sales: { $sum: "$items.quantity" },
                                revenue: {
                                    $sum: { $multiply: ["$items.finalPrice", 0.9] },
                                },
                            },
                        },
                        { $sort: { sales: -1, revenue: -1 } },
                        { $limit: 5 },
                    ],
                },
            },
        ])
            .toArray(),
    ]);
    const productFacet = productAgg[0] ?? {};
    const orderFacet = orderAgg[0] ?? {};
    const sellerProducts = (productFacet.products ?? []);
    const categoryById = new Map(sellerProducts.map((item) => [item._id, item.category]));
    const sellerProductIds = sellerProducts.map((item) => item._id);
    let averageRating = 0;
    if (sellerProductIds.length > 0) {
        const ratingAgg = await reviewModel()
            .aggregate([
            {
                $match: {
                    productId: { $in: sellerProductIds },
                    status: "visible",
                },
            },
            {
                $group: {
                    _id: null,
                    averageRating: { $avg: "$rating" },
                },
            },
        ])
            .toArray();
        averageRating = Number((ratingAgg[0]?.averageRating ?? 0).toFixed(1));
    }
    const totals = orderFacet.totals?.[0] ?? {};
    const monthlyRaw = (orderFacet.monthly ?? []);
    const bestSellingRaw = (orderFacet.bestSelling ?? []);
    return {
        stats: {
            totalProducts: productFacet.total?.[0]?.count ?? 0,
            approvedProducts: productFacet.approved?.[0]?.count ?? 0,
            pendingProducts: productFacet.pending?.[0]?.count ?? 0,
            rejectedProducts: productFacet.rejected?.[0]?.count ?? 0,
            totalSales: totals.totalSales ?? 0,
            estimatedEarnings: Number((totals.estimatedEarnings ?? 0).toFixed(2)),
            averageRating,
        },
        monthlyStats: monthlyRaw.map((entry) => ({
            label: `${MONTH_NAMES[(entry._id.month - 1) % 12]} ${entry._id.year}`,
            sales: entry.sales,
            earnings: Number(entry.earnings.toFixed(2)),
        })),
        bestSellingProducts: bestSellingRaw.map((item) => ({
            _id: item._id,
            name: item.name,
            category: categoryById.get(item._id) || "Digital Asset",
            sales: item.sales,
            revenue: Number(item.revenue.toFixed(2)),
        })),
    };
};
export default {
    createOrder,
    hasPurchasedProduct,
    getBuyerOrders,
    getAllOrders,
    getSellerSales,
    getSellerEarnings,
    getSellerOverview,
};
