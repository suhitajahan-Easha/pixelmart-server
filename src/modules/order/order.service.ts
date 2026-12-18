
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

export default {
  createOrder,
};
