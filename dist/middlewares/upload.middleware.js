import multer from "multer";
import path from "path";
const allowedExtensions = [
    ".zip",
    ".rar",
    ".pdf",
    ".psd",
    ".fig",
    ".ai",
    ".sketch",
    ".html",
    ".css",
    ".js",
    ".ts",
];
const storage = multer.memoryStorage();
export const upload = multer({
    storage,
    limits: {
        fileSize: 50 * 1024 * 1024,
    },
    fileFilter: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();
        if (allowedExtensions.includes(extension)) {
            callback(null, true);
        }
        else {
            callback(new Error("Unsupported product file type."));
        }
    },
});
