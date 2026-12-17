import mongoose from "mongoose";

export const SERVICE_STATUSES = ["active", "inactive"];

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 60,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },
    price: {
      type: Number,
      required: true,
      validate: {
        validator: (value) => Number.isFinite(value) && value > 0,
        message: "Price must be greater than zero.",
      },
    },
    durationMinutes: {
      type: Number,
      required: true,
      validate: {
        validator: (value) =>
          Number.isInteger(value) && value > 0 && value <= 1440,
        message: "Duration must be a positive integer up to 1440 minutes.",
      },
    },
    imageUrl: {
      type: String,
      required: true,
      trim: true,
    },
    imageDeleteUrl: {
      type: String,
      trim: true,
      select: false,
    },
    status: {
      type: String,
      enum: SERVICE_STATUSES,
      default: "active",
    },
    createdBy: {
      type: String,
    },
    updatedBy: {
      type: String,
    },
  },
  { timestamps: true },
);

serviceSchema.index({ status: 1, category: 1, price: 1 });
serviceSchema.index({ status: 1, createdAt: -1 });

export const Service = mongoose.model("Service", serviceSchema);

export const toServiceDto = (service) => ({
  id: service._id.toString(),
  name: service.name,
  category: service.category,
  description: service.description,
  price: service.price,
  durationMinutes: service.durationMinutes,
  imageUrl: service.imageUrl,
  status: service.status,
  createdBy: service.createdBy ?? null,
  updatedBy: service.updatedBy ?? null,
  createdAt: service.createdAt,
  updatedAt: service.updatedAt,
});
