import paymentService from "./payment.service.js";
const createCheckoutSession = async (req, res) => {
    try {
        const { orderId, buyerId } = req.body;
        if (!orderId || !buyerId) {
            return res.status(400).json({
                success: false,
                message: "Order ID and buyer ID are required",
            });
        }
        const result = await paymentService.createCheckoutSession(orderId, buyerId);
        res.status(201).json({
            success: true,
            message: "Checkout session created successfully",
            data: result,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Failed to create checkout session";
        const statusCode = message === "Invalid order or buyer ID" ? 400 :
            message === "Order not found" ? 404 :
                message === "This order cannot be paid" ||
                    message === "Invalid order amount" ? 400 : 500;
        res.status(statusCode).json({
            success: false,
            message,
        });
    }
};
const verifyCheckoutSession = async (req, res) => {
    try {
        const { sessionId } = req.body;
        if (!sessionId) {
            return res.status(400).json({
                success: false,
                message: "Session ID is required",
            });
        }
        const result = await paymentService.verifyCheckoutSession(sessionId);
        res.status(200).json({
            success: true,
            message: "Payment verified successfully",
            data: result,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Payment verification failed";
        const statusCode = message === "Session ID is required" ||
            message === "Payment has not been completed" ||
            message === "Invalid payment session"
            ? 400
            : message === "Payment record not found"
                ? 404
                : 500;
        res.status(statusCode).json({
            success: false,
            message,
        });
    }
};
//admin 
const getAllPayments = async (req, res) => {
    try {
        const search = String(req.query.search || "");
        const status = String(req.query.status || "");
        const payments = await paymentService.getAllPayments(search, status);
        res.status(200).json({
            success: true,
            message: "Payments retrieved successfully",
            data: payments,
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Failed to get payments";
        res.status(500).json({
            success: false,
            message,
        });
    }
};
export default {
    createCheckoutSession,
    verifyCheckoutSession,
    getAllPayments,
};
