import { models, Schema } from "mongoose";
import { IStockAdjustment } from "../types/stockTypes";
import { model } from "mongoose";

const StockAdjustmentSchema = new Schema<IStockAdjustment>(
  {
    note: { type: String, required: false, trim: true },
    is_deleted: { type: Boolean, default: false },
    deleted_at: { type: Date },
    deleted_by: { type: Schema.Types.ObjectId, ref: "Admins" },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: stockAdjustment → stockAdjustmentItems
StockAdjustmentSchema.virtual("items", {
  ref: "StockAdjustmentItem",
  localField: "_id",
  foreignField: "stock_id",
});

export const StockAdjustmentModel =
  models.StockAdjustment ||
  model<IStockAdjustment>("StockAdjustment", StockAdjustmentSchema);
