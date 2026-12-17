import multer from "multer";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.uploadMaxFileSizeBytes,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      callback(
        new AppError("Unsupported image type. Use JPEG, PNG, or WebP.", 415, [
          { field: "image", message: "Unsupported image type. Use JPEG, PNG, or WebP." },
        ]),
      );
      return;
    }
    callback(null, true);
  },
});

const uploadSingleImage = upload.single("image");

export const handleServiceImageUpload = (req, res, next) => {
  uploadSingleImage(req, res, (error) => {
    if (!error) return next();

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return next(
          new AppError("Image is too large.", 413, [
            { field: "image", message: "Image is too large." },
          ]),
        );
      }
      return next(
        new AppError("Image upload failed.", 400, [
          { field: "image", message: "Image upload failed." },
        ]),
      );
    }

    return next(error);
  });
};
