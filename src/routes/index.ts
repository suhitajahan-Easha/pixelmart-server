import { Router } from "express";
import { trainRouter } from "../modules/train/tran.routes.ts";

const router = Router();

router.use('/trains', trainRouter);


export default router;