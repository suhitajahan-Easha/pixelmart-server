
import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.ts";
import orderModel from "./order.model.ts";
import { getProductCollection } from "../product/product.model.ts";
import { reviewModel } from "../review/review.model.ts";
import type { IOrder, IOrderItem } from "./order.interface.ts";

interface RequestedOrderItem {
  productId: string;
  quantity: number;
}

const createOrder = async (
  buyerId: string,
  requestedItems: RequestedOrderItem[]
) => {
  if (!ObjectId.isValid(buyerId)) {
    throw new Error("Invalid buyer ID");
  }

  const buyer = await getDB()
    .collection("user")
    .findOne({ _id: new ObjectId(buyerId) });

  if (!buyer) {
    throw new Error("Buyer not found");
  }

  if (buyer.status === "blocked") {
    throw new Error("Your account is blocked");
  }

  if (!requestedItems.length) {
    throw new Error("Your cart is empty");
  }

  const items: IOrderItem[] = [];

  for (const requestedItem of requestedItems) {
    if (!ObjectId.isValid(requestedItem.productId)) {
      throw new Error("Invalid product ID");
    }

    if (
      !Number.isInteger(requestedItem.quantity) ||
      requestedItem.quantity < 1
    ) {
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
    const sellingPrice =
      product.discountPrice != null &&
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

  const order: IOrder = {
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

export const hasPurchasedProduct = async (
  productId: string,
  buyerId: string
) => {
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

export const getBuyerOrders = async (buyerId: string) => {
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
export const getAllOrders = async (
  search?: string,
  status?: string
) => {
  const match: Record<string, unknown> = {};

  if (status && ["pending", "completed", "cancelled"].includes(status)) {
    match.orderStatus = status;
  }

  if (search) {
    const searchConditions: Record<string, unknown>[] = [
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

export const getSellerSales = async (sellerId: string) => {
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

export const getSellerEarnings = async (sellerId: string) => {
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

const getSellerOverview = async (sellerId: string) => {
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

  const sellerProducts = (productFacet.products ?? []) as {
    _id: string;
    category: string;
  }[];

  const categoryById = new Map(
    sellerProducts.map((item) => [item._id, item.category])
  );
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
  const monthlyRaw = (orderFacet.monthly ?? []) as {
    _id: { year: number; month: number };
    sales: number;
    earnings: number;
  }[];
  const bestSellingRaw = (orderFacet.bestSelling ?? []) as {
    _id: string;
    name: string;
    sales: number;
    revenue: number;
  }[];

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


const getBuyerOverview = async (buyerId: string) => {
  if (!ObjectId.isValid(buyerId)) {
    throw new Error("Invalid buyer ID");
  }

  const [orderAgg, reviewAgg] = await Promise.all([
    orderModel()
      .aggregate([
        { $match: { buyerId, paymentStatus: "paid" } },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalPurchases: { $sum: 1 },
                  totalSpent: { $sum: "$totalAmount" },
                },
              },
            ],
            downloadable: [
              { $unwind: "$items" },
              {
                $group: {
                  _id: "$items.productId",
                  productName: { $first: "$items.productName" },
                  thumbnail: { $first: "$items.thumbnail" },
                  lastPurchasedAt: { $max: "$createdAt" },
                },
              },
              { $sort: { lastPurchasedAt: -1 } },
            ],
            recentPurchases: [
              { $sort: { createdAt: -1 } },
              { $limit: 5 },
              {
                $project: {
                  _id: { $toString: "$_id" },
                  totalAmount: 1,
                  orderStatus: 1,
                  createdAt: 1,
                  items: {
                    $map: {
                      input: "$items",
                      as: "item",
                      in: {
                        productId: "$$item.productId",
                        productName: "$$item.productName",
                        thumbnail: "$$item.thumbnail",
                        finalPrice: "$$item.finalPrice",
                      },
                    },
                  },
                },
              },
            ],
          },
        },
      ])
      .toArray(),

    reviewModel()
      .aggregate([
        { $match: { buyerId, status: "visible" } },
        {
          $facet: {
            count: [{ $count: "count" }],
            recentReviews: [
              { $sort: { createdAt: -1 } },
              { $limit: 5 },
              {
                $project: {
                  _id: { $toString: "$_id" },
                  productId: 1,
                  rating: 1,
                  comment: 1,
                  createdAt: 1,
                },
              },
            ],
          },
        },
      ])
      .toArray(),
  ]);

  const orderFacet = orderAgg[0] ?? {};
  const reviewFacet = reviewAgg[0] ?? {};

  const summary = orderFacet.summary?.[0] ?? {};
  const downloadable = (orderFacet.downloadable ?? []) as {
    _id: string;
    productName: string;
    thumbnail: string;
    lastPurchasedAt: Date;
  }[];

  const recentPurchases = (orderFacet.recentPurchases ?? []) as {
    _id: string;
    totalAmount: number;
    orderStatus: string;
    createdAt: Date;
    items: {
      productId: string;
      productName: string;
      thumbnail: string;
      finalPrice: number;
    }[];
  }[];

  const recentReviews = (reviewFacet.recentReviews ?? []) as {
    _id: string;
    productId: string;
    rating: number;
    comment: string;
    createdAt: Date;
  }[];

  return {
    stats: {
      totalPurchases: summary.totalPurchases ?? 0,
      totalSpent: Number((summary.totalSpent ?? 0).toFixed(2)),
      downloadableProducts: downloadable.length,
      totalReviews: reviewFacet.count?.[0]?.count ?? 0,
    },
    recentPurchases,
    recentDownloads: downloadable.slice(0, 5),
    recentReviews,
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
  getBuyerOverview,
};
