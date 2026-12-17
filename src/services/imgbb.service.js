import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

const unavailable = () => new AppError("Image upload service is unavailable.", 502);

export const uploadImageToImgbb = async (buffer, mimeType) => {
  if (!env.hasImgbb) {
    throw new AppError("Image upload is not configured.", 503);
  }

  const formData = new FormData();
  formData.append("image", new Blob([buffer], { type: mimeType }), "image");

  let response;
  try {
    const url = new URL(env.imgbbUploadUrl);
    url.searchParams.set("key", env.imgbbApiKey);
    response = await fetch(url, { method: "POST", body: formData });
  } catch {
    throw unavailable();
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  const data = payload?.data;
  if (!response.ok || !payload?.success || !data?.url) {
    throw unavailable();
  }

  return {
    imageUrl: data.display_url || data.url,
    imageDeleteUrl: data.delete_url || null,
  };
};

export const deleteImageFromImgbb = async (deleteUrl) => {
  if (!deleteUrl || typeof deleteUrl !== "string") return false;

  try {
    const response = await fetch(deleteUrl, { method: "GET" });
    if (!response.ok) return false;
    const payload = await response.json().catch(() => null);
    return payload?.success === true;
  } catch {
    return false;
  }
};
