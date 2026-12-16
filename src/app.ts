import express, { type Express, type Request, type Response } from "express";
import cors from "cors";
import router from "./routes/index.ts";

const app: Express = express();

app.use(cors({
  origin: "http://localhost:3000",
}));

app.use(express.json());
app.use("/api/v1", router);

app.get("/", (req: Request, res: Response) => {
  res.send("Hi World!");
});

export default app;