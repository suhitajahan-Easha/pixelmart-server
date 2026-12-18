
import { ObjectId } from "mongodb";
import orderModel from "./order.model.ts";
import { getProductCollection } from "../product/product.model.ts";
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


export default {
  createOrder,
   hasPurchasedProduct,
   getBuyerOrders,
   getAllOrders,
  getSellerSales,
  getSellerEarnings,
};
