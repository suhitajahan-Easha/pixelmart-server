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
    if (req.url && req.url.startsWith("/dist/vercel.js")) {
        const parsed = new URL(req.url, "http://localhost");
        const targetPath = parsed.searchParams.get("__path");
        if (targetPath !== null) {
            parsed.searchParams.delete("__path");
            const normalizedPath = targetPath.startsWith("/")
                ? targetPath
                : `/${targetPath}`;
            const query = parsed.searchParams.toString();
            req.url = query ? `${normalizedPath}?${query}` : normalizedPath;
        }
    }
    await ensureConnected();
    return app(req, res);
}
