import { model, models, Schema } from "mongoose";
import { IStockAdjustmentItem } from "../types/stockTypes";

const StockAdjustmentItemSchema = new Schema<IStockAdjustmentItem>(
  {
    stock_id: {
      type: Schema.Types.ObjectId,
      ref: "StockAdjustment",
      required: true,
    },
    product_variant_id: {
      type: Schema.Types.ObjectId,
      ref: "ProductVariant",
      required: true,
    },
    adjustment_type: {
      type: String,
      enum: ["increase", "decrease"],
      required: true,
    },
    adjustment_quantity: { type: Number, required: true, min: 1 },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

export const StockAdjustmentItemModel =
  models.StockAdjustmentItem ||
  model<IStockAdjustmentItem>("StockAdjustmentItem", StockAdjustmentItemSchema);
