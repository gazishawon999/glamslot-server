import { Router } from "express";
import { getAuth } from "../config/auth.js";
import { authenticate } from "../middleware/authenticate.js";
import { validate } from "../middleware/validate.js";
import { handleServiceImageUpload } from "../middleware/upload.js";
import { updateProfileSchema } from "../validators/user.validator.js";
import { deleteImageFromImgbb, uploadImageToImgbb } from "../services/imgbb.service.js";
import { toUserDto } from "../utils/user-dto.js";
import { AppError } from "../utils/app-error.js";

const router = Router();

router.use(authenticate);

const userNotFound = () => new AppError("User not found.", 404);

const getProfileContext = async () => (await getAuth().$context);

router.get("/me", async (req, res) => {
  const context = await getProfileContext();
  const record = await context.internalAdapter.findUserById(req.user.id);
  if (!record) throw userNotFound();

  res.status(200).json({
    success: true,
    message: "Profile retrieved successfully.",
    data: { user: toUserDto(record) },
  });
});

router.patch("/me", validate(updateProfileSchema, "body"), async (req, res) => {
  const body = req.validated.body;
  const updates = {};

  if (body.name !== undefined) updates.name = body.name;
  if (body.phone !== undefined) {
    updates.phone = body.phone === "" ? null : body.phone;
  }

  const context = await getProfileContext();
  const updated = await context.internalAdapter.updateUser(req.user.id, updates);

  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    data: { user: toUserDto(updated) },
  });
});

router.patch("/me/image", handleServiceImageUpload, async (req, res) => {
  if (!req.file) {
    throw new AppError("A profile image is required.", 400, [
      { field: "image", message: "A profile image is required." },
    ]);
  }

  const uploaded = await uploadImageToImgbb(req.file.buffer, req.file.mimetype);

  let updated;
  try {
    const context = await getProfileContext();
    updated = await context.internalAdapter.updateUser(req.user.id, {
      image: uploaded.imageUrl,
    });
  } catch (error) {
    await deleteImageFromImgbb(uploaded.imageDeleteUrl);
    throw error;
  }

  res.status(200).json({
    success: true,
    message: "Profile image updated successfully.",
    data: { user: toUserDto(updated) },
  });
});

export default router;
