// preOrder.model.ts
import mongoose, { Schema, Document, Model } from "mongoose";
import { IOrderDoc, OrderModel } from "../../orders/schema/orderSchema";

// PreOrder-specific fields
export interface IPreOrderDoc extends IOrderDoc {
  followup_date?: Date;
  followup_notes?: string;
  followup_status: "pending" | "contacted" | "closed" | "lost";
  is_star_lead: boolean;
}

const PreOrderSchema = new Schema<IPreOrderDoc>({
  followup_date: { type: Date },
  followup_notes: { type: String },
  followup_status: {
    type: String,
    enum: ["pending", "contacted", "closed", "lost"],
    default: "pending",
  },
  is_star_lead: { type: Boolean, default: false },
});

// 🔹 Use discriminator with existence check
export const PreOrderModel: Model<IPreOrderDoc> =
  mongoose.models.PreOrder ||
  OrderModel.discriminator<IPreOrderDoc>("PreOrder", PreOrderSchema);
