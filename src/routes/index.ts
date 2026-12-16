import { Router } from "express";

import userRouter from "../modules/user/user.route.ts";

const router = Router();


router.use("/admin/users", userRouter);


export default router;