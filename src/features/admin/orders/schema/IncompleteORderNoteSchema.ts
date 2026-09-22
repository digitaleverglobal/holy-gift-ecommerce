// models/IncompleteOrderNote.ts
import mongoose, { Model, Schema, Document, Types } from "mongoose";
import { IAdmin } from "../../admins/types/admin.types";

export interface IIncompleteOrderNote {
  _id: Types.ObjectId;
  content: string;
  created_by: Types.ObjectId | IAdmin;
  incomplete_order: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const IncompleteOrderNoteSchema = new Schema<IIncompleteOrderNote>(
  {
    content: {
      type: String,
      required: true,
      trim: true,
    },
    created_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins", // Changed to "Admin" to match your other references
      required: true,
    },
    incomplete_order: {
      type: Schema.Types.ObjectId,
      ref: "IncompleteOrder",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const IncompleteOrderNoteModel: Model<IIncompleteOrderNote> =
  mongoose.models.IncompleteOrderNote || 
  mongoose.model<IIncompleteOrderNote>("IncompleteOrderNote", IncompleteOrderNoteSchema);