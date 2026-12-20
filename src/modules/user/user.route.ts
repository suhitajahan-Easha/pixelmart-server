import { Router } from "express";
import userController from "./user.controller.ts";
import { verifyToken } from "../../middlewares/auth.middleware.ts";
import { verifyRole } from "../../middlewares/role.middleware.ts";

const userRouter = Router();

userRouter.use(verifyToken, verifyRole("admin"));

userRouter.get("/", userController.getAllUsers);
userRouter.get("/:id", userController.getUserById);
userRouter.patch("/:id/role", userController.changeUserRole);
userRouter.patch("/:id/block", userController.blockUser);
userRouter.patch("/:id/unblock", userController.unblockUser);

export default userRouter;