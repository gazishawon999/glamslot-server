import { Router } from "express";
import mongoose from "mongoose";
import { Service, toServiceDto } from "../models/service.model.js";
import {
  ACTIVE_APPOINTMENT_STATUSES,
  Appointment,
} from "../models/appointment.model.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { handleServiceImageUpload } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import {
  adminListQuerySchema,
  createServiceSchema,
  updateServiceSchema,
  updateServiceStatusSchema,
} from "../validators/service.validator.js";
import {
  SERVICE_SORTS,
  buildPaginationMeta,
  buildServiceFilter,
  getPagination,
} from "../utils/service-query.js";
import { deleteImageFromImgbb, uploadImageToImgbb } from "../services/imgbb.service.js";
import { AppError } from "../utils/app-error.js";

const router = Router();

router.use(authenticate, authorize("admin"));

const notFound = () => new AppError("Service not found.", 404);
const roundPrice = (value) => Math.round(value * 100) / 100;

const findServiceOr404 = async (id, { withDeleteUrl = false } = {}) => {
  if (!mongoose.isValidObjectId(id)) throw notFound();
  const query = Service.findById(id);
  if (withDeleteUrl) query.select("+imageDeleteUrl");
  const service = await query;
  if (!service) throw notFound();
  return service;
};

const validationError = (error) =>
  new AppError(
    "Validation failed.",
    400,
    error.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join(".") : "body",
      message: issue.message,
    })),
  );

router.post(
  "/",
  handleServiceImageUpload,
  validate(createServiceSchema, "body"),
  async (req, res) => {
    const body = req.validated.body;

    let imageUrl = body.imageUrl ?? null;
    let imageDeleteUrl = null;
    let uploaded = false;

    if (req.file) {
      const uploadedImage = await uploadImageToImgbb(req.file.buffer, req.file.mimetype);
      imageUrl = uploadedImage.imageUrl;
      imageDeleteUrl = uploadedImage.imageDeleteUrl;
      uploaded = true;
    }

    if (!imageUrl) {
      throw new AppError("A service image is required.", 400, [
        { field: "image", message: "A service image is required." },
      ]);
    }

    let service;
    try {
      service = await Service.create({
        name: body.name,
        category: body.category,
        description: body.description,
        price: roundPrice(body.price),
        durationMinutes: body.durationMinutes,
        imageUrl,
        imageDeleteUrl,
        status: body.status,
        createdBy: req.user.id,
        updatedBy: req.user.id,
      });
    } catch (error) {
      if (uploaded) await deleteImageFromImgbb(imageDeleteUrl);
      throw error;
    }

    res.status(201).json({
      success: true,
      message: "Service created successfully.",
      data: { service: toServiceDto(service) },
    });
  },
);

router.get("/", validate(adminListQuerySchema, "query"), async (req, res) => {
  const query = req.validated.query;
  const filter = buildServiceFilter(query);
  const { skip, limit, page } = getPagination(query);

  const [total, services] = await Promise.all([
    Service.countDocuments(filter),
    Service.find(filter).sort(SERVICE_SORTS[query.sort]).skip(skip).limit(limit),
  ]);

  res.status(200).json({
    success: true,
    message: "Services retrieved successfully.",
    data: {
      services: services.map(toServiceDto),
      pagination: buildPaginationMeta({ page, limit, total }),
    },
  });
});

router.patch("/:id", handleServiceImageUpload, async (req, res) => {
  const service = await findServiceOr404(req.params.id, { withDeleteUrl: true });

  const parsed = updateServiceSchema.safeParse(req.body ?? {});
  if (!parsed.success) throw validationError(parsed.error);
  const updates = parsed.data;

  let replacement = null;
  if (req.file) {
    replacement = await uploadImageToImgbb(req.file.buffer, req.file.mimetype);
  } else if (updates.imageUrl) {
    replacement = { imageUrl: updates.imageUrl, imageDeleteUrl: null };
  }

  const imageChanged = replacement !== null && replacement.imageUrl !== service.imageUrl;
  const previousDeleteUrl = service.imageDeleteUrl;

  if (updates.name !== undefined) service.name = updates.name;
  if (updates.category !== undefined) service.category = updates.category;
  if (updates.description !== undefined) service.description = updates.description;
  if (updates.price !== undefined) service.price = roundPrice(updates.price);
  if (updates.durationMinutes !== undefined) service.durationMinutes = updates.durationMinutes;
  if (updates.status !== undefined) service.status = updates.status;
  if (imageChanged) {
    service.imageUrl = replacement.imageUrl;
    service.imageDeleteUrl = replacement.imageDeleteUrl;
  }
  service.updatedBy = req.user.id;

  try {
    await service.save();
  } catch (error) {
    if (imageChanged && req.file) await deleteImageFromImgbb(replacement.imageDeleteUrl);
    throw error;
  }

  if (imageChanged && previousDeleteUrl) {
    await deleteImageFromImgbb(previousDeleteUrl);
  }

  res.status(200).json({
    success: true,
    message: "Service updated successfully.",
    data: { service: toServiceDto(service) },
  });
});

router.patch(
  "/:id/status",
  validate(updateServiceStatusSchema, "body"),
  async (req, res) => {
    const service = await findServiceOr404(req.params.id);
    service.status = req.validated.body.status;
    service.updatedBy = req.user.id;
    await service.save();

    res.status(200).json({
      success: true,
      message: "Service status updated successfully.",
      data: { service: toServiceDto(service) },
    });
  },
);

router.delete("/:id", async (req, res) => {
  const service = await findServiceOr404(req.params.id, { withDeleteUrl: true });
  const deleteUrl = service.imageDeleteUrl;
  const id = service._id.toString();

  const activeBookings = await Appointment.countDocuments({
    serviceId: service._id,
    appointmentStatus: { $in: ACTIVE_APPOINTMENT_STATUSES },
  });
  if (activeBookings > 0) {
    throw new AppError(
      "This service has upcoming appointments and cannot be deleted. Deactivate it instead.",
      409,
      [
        {
          field: "service",
          message:
            "This service has upcoming appointments and cannot be deleted. Deactivate it instead.",
        },
      ],
    );
  }

  await service.deleteOne();
  if (deleteUrl) await deleteImageFromImgbb(deleteUrl);

  res.status(200).json({
    success: true,
    message: "Service deleted successfully.",
    data: { id },
  });
});

export default router;
