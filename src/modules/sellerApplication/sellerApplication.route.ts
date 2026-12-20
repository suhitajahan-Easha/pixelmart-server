
import { Router } from "express";
import { verifyToken } from "../../middlewares/auth.middleware.ts";
import { verifyRole } from "../../middlewares/role.middleware.ts";

import {
  createSellerApplicationController,
  getMySellerApplicationController,
  getAllSellerApplicationsController,
  approveSellerApplicationController,
  rejectSellerApplicationController,
} from "./sellerApplication.controller.ts";

const router = Router();

router.post(
  "/",
  verifyToken,
  verifyRole("buyer"),
  createSellerApplicationController
);
router.get(
  "/",
  verifyToken,
  verifyRole("admin"),
  getAllSellerApplicationsController
);
router.get("/:userId", verifyToken, getMySellerApplicationController);

router.patch(
  "/:applicationId/approve",
  verifyToken,
  verifyRole("admin"),
  approveSellerApplicationController
);

router.patch(
  "/:applicationId/reject",
  verifyToken,
  verifyRole("admin"),
  rejectSellerApplicationController
);

export default router;
