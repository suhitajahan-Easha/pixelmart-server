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

import { Router, type Request, type Response } from "express";
import { getPublicProducts } from "../product/product.service.ts";

const router = Router();

const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models";

type GeminiResponse = {
  candidates?: {
    content?: {
      parts?: { text?: string }[];
    };
  }[];
  error?: {
    message?: string;
  };
};

router.post("/", async (req: Request, res: Response) => {
  try {
    const message =
      typeof req.body?.message === "string" ? req.body.message.trim() : "";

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

    // Use real approved products as context for the AI
    const { products } = await getPublicProducts({ limit: 50 });

    const catalog = products
      .map((product, index) => {
        const hasDiscount =
          product.discountPrice != null &&
          product.discountPrice < product.regularPrice;
        const price = hasDiscount
          ? `$${product.discountPrice} (was $${product.regularPrice})`
          : `$${product.regularPrice}`;

        return `${index + 1}. ${product.name} | ${product.category} | ${price} | tags: ${(product.tags ?? []).join(", ")} | ${product.shortDescription}`;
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

    const modelName = model.replace(/^models\//, "");

    const response = await fetch(
      `${GEMINI_API_URL}/${modelName}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1024,
          },
        }),
        signal: AbortSignal.timeout(30000),
      }
    );

    const data = (await response.json().catch(() => null)) as GeminiResponse | null;

    if (!response.ok) {
      console.error("Gemini API error:", data);
      return res.status(502).json({
        success: false,
        message: data?.error?.message || "AI service returned an error",
      });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? "")
        .join("")
        .trim() ?? "";

    if (!reply) {
      return res.status(502).json({
        success: false,
        message: "AI did not return a response. Please try again.",
      });
    }

    // Match the products the AI mentioned so the frontend can show cards
    const lowerReply = reply.toLowerCase();
    const recommendedProducts = products
      .filter((product) =>
        lowerReply.includes(String(product.name).toLowerCase())
      )
      .slice(0, 6);

    return res.status(200).json({
      success: true,
      message: "AI response generated successfully",
      data: {
        reply,
        products: recommendedProducts,
      },
    });
  } catch (error) {
    console.error("Chat error:", error);

    if (error instanceof Error && error.name === "TimeoutError") {
      return res.status(504).json({
        success: false,
        message: "AI took too long to respond. Please try again.",
      });
    }

    return res.status(500).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to get AI response",
    });
  }
});

export default router;
//gemma-4-26b-a4b-it