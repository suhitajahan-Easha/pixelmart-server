import { Router } from "express";
import userController from "./user.controller.ts";

const userRouter = Router();

userRouter.get("/", userController.getAllUsers);
userRouter.get("/:id", userController.getUserById);
userRouter.patch("/:id/role", userController.changeUserRole);
userRouter.patch("/:id/block", userController.blockUser);
userRouter.patch("/:id/unblock", userController.unblockUser);

export default userRouter;