
import type { Request, Response, NextFunction } from "express";

type UserRole = "buyer" | "seller" | "admin";

export const verifyRole = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized! Please login first.",
      });
    }

    if (!req.user.role || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden! You don't have permission.",
      });
    }

    next();
  };
};
