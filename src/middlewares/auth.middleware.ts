import type { Request, Response, NextFunction } from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../config/db.ts";
import {
  createRemoteJWKSet,
  jwtVerify,
  type JWTPayload,
} from "jose";

type UserPayload = JWTPayload & {
  id?: string;
  role?: "buyer" | "seller" | "admin";
  status?: "active" | "blocked";
  email?: string;
  name?: string;
};

declare global {
  namespace Express {
    interface Request {
      user?: UserPayload;
    }
  }
}

let JWKS: ReturnType<typeof createRemoteJWKSet> | null = null;

const getJWKS = () => {
  const clientUrl = process.env.CORS_ORIGIN;

  if (!clientUrl) {
    throw new Error("CLIENT_URL environment variable is missing");
  }

  if (!JWKS) {
    JWKS = createRemoteJWKSet(
      new URL("/api/auth/jwks", clientUrl)
    );
  }

  return JWKS;
};

export const verifyToken = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized! Token is required.",
    });
  }

  const token = authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized! Token is missing.",
    });
  }

  try {
    const { payload } = await jwtVerify(token, getJWKS());

    const userId = typeof payload.id === "string" ? payload.id : payload.sub;

    if (typeof userId !== "string" || !ObjectId.isValid(userId)) {
      return res.status(401).json({
        success: false,
        message: "Invalid user information.",
      });
    }

    // Get current user information from MongoDB
    const user = await getDB()
      .collection("user")
      .findOne({ _id: new ObjectId(userId) });

    if (!user || user.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Your account is blocked or unavailable.",
      });
    }

    // Use current database role, not the old JWT role
    req.user = {
      ...payload,
      id: userId,
      role: user.role,
      status: user.status,
    } as UserPayload;

    next();
  } catch (error) {
    console.error("JWT verification error:", error);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }

};