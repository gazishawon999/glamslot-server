import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { handleServiceImageUpload } from "../middleware/upload.js";
import { uploadImageToImgbb } from "../services/imgbb.service.js";
import { AppError } from "../utils/app-error.js";

const router = Router();

router.post(
  "/image",
  authenticate,
  authorize("admin"),
  handleServiceImageUpload,
  async (req, res) => {
    if (!req.file) {
      throw new AppError("A service image is required.", 400, [
        { field: "image", message: "A service image is required." },
      ]);
    }

    const { imageUrl } = await uploadImageToImgbb(req.file.buffer, req.file.mimetype);

    res.status(200).json({
      success: true,
      message: "Image uploaded successfully.",
      data: { imageUrl },
    });
  },
);

export default router;
