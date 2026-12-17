
import dotenv from "dotenv";
import { supabase } from "../config/supabase.ts";

dotenv.config();

const bucketName = process.env.SUPABASE_BUCKET_NAME;

if (!bucketName) {
  throw new Error("Supabase bucket name is missing");
}

export const uploadFile = async (
  file: Express.Multer.File
) => {
  const fileName = `${Date.now()}-${file.originalname}`;

  const { data, error } = await supabase.storage
    .from(bucketName)
    .upload(fileName, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) {
    throw new Error(error.message);
  }

  return data.path;
};