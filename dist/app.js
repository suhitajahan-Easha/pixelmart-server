import express, {} from "express";
import cors from "cors";
import dotenv from "dotenv";
import router from "./routes/index.js";
dotenv.config();
const app = express();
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
app.get("/", (req, res) => {
    res.send("Hi World!");
});
export default app;
