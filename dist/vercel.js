import app from "./app.js";
import { connectDB } from "./config/db.js";
let connectionPromise = null;
const ensureConnected = () => {
    if (!connectionPromise) {
        connectionPromise = connectDB().catch((error) => {
            connectionPromise = null;
            throw error;
        });
    }
    return connectionPromise;
};
export default async function handler(req, res) {
    await ensureConnected();
    return app(req, res);
}
