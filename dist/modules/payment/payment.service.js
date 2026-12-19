import { ObjectId } from "mongodb";
import stripe from "../../config/stripe.js";
import orderModel from "../order/order.model.js";
import paymentModel from "./payment.model.js";
const createCheckoutSession = async (orderId, buyerId) => {
    if (!ObjectId.isValid(orderId) || !ObjectId.isValid(buyerId)) {
        throw new Error("Invalid order or buyer ID");
    }
    // Find the buyer's order
    const order = await orderModel().findOne({
        _id: new ObjectId(orderId),
        buyerId,
    });
    if (!order) {
        throw new Error("Order not found");
    }
    if (order.paymentStatus !== "pending") {
        throw new Error("This order cannot be paid");
    }
    if (order.totalAmount <= 0) {
        throw new Error("Invalid order amount");
    }
    const frontendUrl = process.env.CORS_ORIGIN;
    if (!frontendUrl) {
        throw new Error("FRONTEND_URL is not configured");
    }
    // Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: order.items.map((item) => ({
            price_data: {
                currency: "usd",
                product_data: {
                    name: item.productName,
                },
                unit_amount: Math.round((item.finalPrice / item.quantity) * 100),
            },
            quantity: item.quantity,
        })),
        metadata: {
            orderId,
            buyerId,
        },
        success_url: `${frontendUrl}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${frontendUrl}/payment-cancelled?orderId=${orderId}`,
    });
    if (!session.url) {
        throw new Error("Failed to create Stripe Checkout URL");
    }
    // Save payment information
    await paymentModel().insertOne({
        orderId,
        buyerId,
        checkoutSessionId: session.id,
        paymentGateway: "stripe",
        amount: order.totalAmount,
        paymentStatus: "pending",
        createdAt: new Date(),
        updatedAt: new Date(),
    });
    return {
        checkoutUrl: session.url,
        sessionId: session.id,
    };
};
const verifyCheckoutSession = async (sessionId) => {
    if (!sessionId) {
        throw new Error("Session ID is required");
    }
    // Retrieve session directly from Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid") {
        throw new Error("Payment has not been completed");
    }
    const orderId = session.metadata?.orderId;
    const buyerId = session.metadata?.buyerId;
    if (!orderId || !buyerId) {
        throw new Error("Invalid payment session");
    }
    // Find payment record
    const payment = await paymentModel().findOne({
        checkoutSessionId: sessionId,
        orderId,
        buyerId,
    });
    if (!payment) {
        throw new Error("Payment record not found");
    }
    // Update payment record
    await paymentModel().updateOne({ _id: payment._id }, {
        $set: {
            paymentStatus: "paid",
            transactionId: typeof session.payment_intent === "string"
                ? session.payment_intent
                : session.payment_intent?.id,
            validationDate: new Date(),
            updatedAt: new Date(),
        },
    });
    // Update order payment status
    await orderModel().updateOne({
        _id: new ObjectId(orderId),
        buyerId,
    }, {
        $set: {
            paymentStatus: "paid",
            orderStatus: "completed",
            updatedAt: new Date(),
        },
    });
    return {
        orderId,
        paymentStatus: "paid",
        transactionId: typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id,
    };
};
const getAllPayments = async (search, status) => {
    const match = {};
    if (status && ["pending", "paid", "failed"].includes(status)) {
        match.paymentStatus = status;
    }
    const pipeline = [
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
        {
            $addFields: {
                buyer: { $arrayElemAt: ["$buyer", 0] },
            },
        },
        {
            $lookup: {
                from: "orders",
                let: { orderId: "$orderId" },
                pipeline: [
                    {
                        $match: {
                            $expr: {
                                $eq: [{ $toString: "$_id" }, "$$orderId"],
                            },
                        },
                    },
                    {
                        $project: {
                            totalAmount: 1,
                            orderStatus: 1,
                            items: 1,
                        },
                    },
                ],
                as: "order",
            },
        },
        {
            $addFields: {
                order: { $arrayElemAt: ["$order", 0] },
            },
        },
    ];
    if (search) {
        pipeline.push({
            $match: {
                transactionId: { $regex: search, $options: "i" },
            },
        });
    }
    pipeline.push({ $match: match }, { $sort: { createdAt: -1 } });
    return paymentModel().aggregate(pipeline).toArray();
};
export default {
    createCheckoutSession,
    verifyCheckoutSession,
    getAllPayments,
};
