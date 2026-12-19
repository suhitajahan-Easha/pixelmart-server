import type { Request, Response } from "express";
import app from "./app.ts";
import { connectDB } from "./config/db.ts";

let connectionPromise: Promise<void> | null = null;

const ensureConnected = () => {
  if (!connectionPromise) {
    connectionPromise = connectDB().catch((error) => {
      connectionPromise = null;
      throw error;
    });
  }
  return connectionPromise;
};

export default async function handler(req: Request, res: Response) {
  await ensureConnected();
  return app(req, res);
}
