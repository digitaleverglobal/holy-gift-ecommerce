import mongoose, { type Document, Schema } from "mongoose";
import { ICollection } from "../types/collection.types";

const collectionSchema = new Schema<ICollection>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [2, "Title must be at least 2 characters long"],
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    translation: {
      type: String,
      trim: true,
      maxlength: [200, "Translation cannot exceed 200 characters"],
    },
    priority: {
      type: Number,
      required: [true, "Priority is required"],
      min: [0, "Priority must be at least 0"],
      default: 0,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    image: {
      type: String,
      trim: true,
    },
    cover_photo: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ["active", "inactive"],
        message: "Status must be either active or inactive",
      },
      default: "active",
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      virtuals: true,
    },
  }
);

// Indexes
collectionSchema.index({ title: 1 });
collectionSchema.index({ status: 1 });
collectionSchema.index({ priority: -1 });
collectionSchema.index({ created_at: -1 });
collectionSchema.index({ title: "text", description: "text" });

// Prevent duplicate model compilation
export const CollectionModel =
  mongoose.models.Collection ||
  mongoose.model<ICollection>("Collection", collectionSchema);
