// import { Router } from "express";
// import { GoogleGenAI } from "@google/genai";
// const router = Router();
// // Admin routes
// router.get("/general",async (req,res)=>{
//     const ai = new GoogleGenAI({});
// const interaction = await ai.interactions.create({
//   model: "gemini-helium",
//   input: "Explain how AI works in a few words",
// });
// res.send({
//     message:interaction.output_text
// })
// });
// export default router;
import { Router } from "express";
import { getPublicProducts } from "../product/product.service.js";
const router = Router();
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const FALLBACK_MODELS = [
    "gemini-2.5-flash-lite",
    "gemini-3.5-flash-lite",
    "gemini-2.0-flash",
];
const callGeminiModel = async (modelName, apiKey, prompt) => {
    const response = await fetch(`${GEMINI_API_URL}/${modelName}:generateContent?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
                temperature: 0.5,
                maxOutputTokens: 300,
            },
        }),
        signal: AbortSignal.timeout(15000),
    });
    const data = (await response.json().catch(() => null));
    return { response, data };
};
router.post("/", async (req, res) => {
    try {
        const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
        if (!message) {
            return res.status(400).json({
                success: false,
                message: "Message is required",
            });
        }
        const apiKey = process.env.GEMINI_API_KEY;
        const model = process.env.GEMINI_AI_MODEL;
        if (!apiKey || !model) {
            return res.status(500).json({
                success: false,
                message: "AI service is not configured",
            });
        }
        // Fetch approved products and narrow down to the top 15 relevant items for fast responses
        const { products } = await getPublicProducts({ limit: 50 });
        const keywords = message
            .toLowerCase()
            .split(/\s+/)
            .filter((word) => word.length > 2);
        const rankedProducts = [...products].sort((a, b) => {
            const scoreProduct = (p) => {
                const text = `${p.name} ${p.category} ${(p.tags ?? []).join(" ")} ${p.shortDescription}`.toLowerCase();
                return keywords.reduce((sum, kw) => sum + (text.includes(kw) ? 1 : 0), 0);
            };
            return scoreProduct(b) - scoreProduct(a);
        });
        const contextProducts = rankedProducts.slice(0, 15);
        const catalog = contextProducts
            .map((product, index) => {
            const hasDiscount = product.discountPrice != null &&
                product.discountPrice < product.regularPrice;
            const price = hasDiscount
                ? `$${product.discountPrice} (was $${product.regularPrice})`
                : `$${product.regularPrice}`;
            return `${index + 1}. ${product.name} | ${product.category} | ${price} | ${(product.tags ?? []).slice(0, 4).join(", ")}`;
        })
            .join("\n");
        const prompt = [
            "You are PixelMart's AI shopping assistant for a digital products marketplace.",
            "Recommend only products from the catalog below that best match the user's request.",
            "Always use the exact product names from the catalog. Never invent products or prices.",
            "Keep the answer short, friendly, and helpful (maximum 120 words).",
            "If nothing matches, say so and suggest browsing categories instead.",
            "",
            "Catalog:",
            catalog || "(no products available)",
            "",
            `User request: ${message}`,
        ].join("\n");
        const primaryModel = model.replace(/^models\//, "");
        const modelsToTry = [
            primaryModel,
            ...FALLBACK_MODELS.filter((m) => m !== primaryModel),
        ];
        let reply = "";
        let lastErrorMessage = "AI service returned an error";
        let sawTimeout = false;
        for (const currentModel of modelsToTry) {
            try {
                const { response, data } = await callGeminiModel(currentModel, apiKey, prompt);
                if (!response.ok) {
                    lastErrorMessage =
                        data?.error?.message || `AI service error (${response.status})`;
                    console.error(`Gemini API error (${currentModel}):`, data);
                    // Retry with next fallback model on overload, rate-limit, or unavailable model
                    if ([404, 429, 500, 503].includes(response.status)) {
                        continue;
                    }
                    return res.status(502).json({
                        success: false,
                        message: lastErrorMessage,
                    });
                }
                const candidateText = data?.candidates?.[0]?.content?.parts
                    ?.map((part) => part.text ?? "")
                    .join("")
                    .trim() ?? "";
                if (candidateText) {
                    reply = candidateText;
                    break;
                }
            }
            catch (err) {
                if (err instanceof Error && err.name === "TimeoutError") {
                    sawTimeout = true;
                    console.error(`Gemini timeout (${currentModel})`);
                    continue;
                }
                throw err;
            }
        }
        if (!reply) {
            if (sawTimeout) {
                return res.status(504).json({
                    success: false,
                    message: "AI took too long to respond. Please try again.",
                });
            }
            return res.status(502).json({
                success: false,
                message: lastErrorMessage,
            });
        }
        // Match the products the AI mentioned so the frontend can show cards
        const lowerReply = reply.toLowerCase();
        const recommendedProducts = contextProducts
            .filter((product) => lowerReply.includes(String(product.name).toLowerCase()))
            .slice(0, 6);
        return res.status(200).json({
            success: true,
            message: "AI response generated successfully",
            data: {
                reply,
                products: recommendedProducts,
            },
        });
    }
    catch (error) {
        console.error("Chat error:", error);
        return res.status(500).json({
            success: false,
            message: error instanceof Error ? error.message : "Failed to get AI response",
        });
    }
});
export default router;
//gemma-4-26b-a4b-it
