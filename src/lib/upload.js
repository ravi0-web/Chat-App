import { supabase, SUPABASE_BUCKET } from "../config/supabase";

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const upload = async (file, folder = "images") => {
  if (!file) {
    throw new Error("No file selected for upload.");
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Only PNG, JPG, WEBP, and GIF images are allowed.");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Image must be 5 MB or smaller.");
  }

  const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `${folder}/${Date.now()}_${sanitizedName}`;

  const { data, error } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .upload(filePath, file, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    throw new Error(error.message || "Failed to upload image to Supabase Storage.");
  }

  const { data: publicUrlData } = supabase.storage
    .from(SUPABASE_BUCKET)
    .getPublicUrl(data.path);

  if (!publicUrlData?.publicUrl) {
    throw new Error("Could not retrieve public URL for uploaded image.");
  }

  return publicUrlData.publicUrl;
};

export default upload;
