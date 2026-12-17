
import { Router } from "express";

import {
  createSellerApplicationController,
  getMySellerApplicationController,
  getAllSellerApplicationsController,
  approveSellerApplicationController,
  rejectSellerApplicationController,
} from "./sellerApplication.controller.ts";

const router = Router();

router.post("/", createSellerApplicationController);
router.get("/", getAllSellerApplicationsController);
router.get("/:userId", getMySellerApplicationController);

router.patch(
  "/:applicationId/approve",
  approveSellerApplicationController
);

router.patch(
  "/:applicationId/reject",
  rejectSellerApplicationController
);

export default router;
