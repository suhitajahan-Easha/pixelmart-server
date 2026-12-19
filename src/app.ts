import express, { type Express, type Request, type Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import router from "./routes/index.ts";

dotenv.config();

const app: Express = express();

const corsOrigin = process.env.CORS_ORIGIN;

if (!corsOrigin) {
  throw new Error("CORS_ORIGIN environment variable is missing");
}

app.use(cors({
  origin: corsOrigin,
}));

app.use(express.json());
// app.use((req, res, next) => {
//   console.log("Request body:", req.body);
//   next();
// });

app.use("/api/v1", router);

app.get("/", (req: Request, res: Response) => {
  res.send("Hi World!");
});

export default app;