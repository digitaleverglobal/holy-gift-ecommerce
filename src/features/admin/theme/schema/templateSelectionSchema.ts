import mongoose, { Schema } from "mongoose";
import { ITemplateSelection } from "../types/templateSelection.type";

// Mongoose Schema for Template Selection
const templateSelectionSchema = new Schema<ITemplateSelection>(
  {
    template_number: {
      type: Number,
      required: true,
      enum: [1, 2], // Restrict to template numbers 1 or 2
      default: 1,
    },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

// Safe model export (Next.js hot-reload fix)
export const TemplateSelectionModel =
  mongoose.models.TemplateSelection ||
  mongoose.model<ITemplateSelection>(
    "TemplateSelection",
    templateSelectionSchema
  );
