import { Router } from "express";
import mongoose from "mongoose";
import { Service, toServiceDto } from "../models/service.model.js";
import { authenticate } from "../middleware/authenticate.js";
import { validate } from "../middleware/validate.js";
import { publicListQuerySchema } from "../validators/service.validator.js";
import {
  SERVICE_SORTS,
  buildPaginationMeta,
  buildServiceFilter,
  getPagination,
} from "../utils/service-query.js";
import { AppError } from "../utils/app-error.js";

const router = Router();

const notFound = () => new AppError("Service not found.", 404);

router.get("/categories", async (_req, res) => {
  const categories = await Service.aggregate([
    { $match: { status: "active" } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
  ]);

  res.status(200).json({
    success: true,
    message: "Service categories retrieved successfully.",
    data: {
      categories: categories.map((entry) => ({ name: entry._id, count: entry.count })),
    },
  });
});

router.get("/featured", async (_req, res) => {
  const services = await Service.find({ status: "active" })
    .sort({ createdAt: -1, _id: -1 })
    .limit(6);

  res.status(200).json({
    success: true,
    message: "Featured services retrieved successfully.",
    data: { services: services.map(toServiceDto) },
  });
});

router.get("/", validate(publicListQuerySchema, "query"), async (req, res) => {
  const query = req.validated.query;
  const filter = buildServiceFilter({ ...query, status: "active" });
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

router.get("/:id", authenticate, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound();

    const service = await Service.findById(req.params.id);
    if (!service) throw notFound();
    if (service.status !== "active" && req.user.role !== "admin") throw notFound();

    res.status(200).json({
      success: true,
      message: "Service retrieved successfully.",
      data: { service: toServiceDto(service) },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
