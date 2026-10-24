import mongoose, { Model, Schema, Types } from "mongoose";

export interface IOrderAutoAssignDoc {
  _id: Types.ObjectId;
  admin: Types.ObjectId;
  enabled: boolean;
  // Round-robin cursor: the employee with the oldest value receives the next
  // order. null (never assigned) sorts first, so a newly enabled employee is
  // picked up straight away.
  last_assigned_at: Date | null;
  total_auto_assigned: number;
  updated_by?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const OrderAutoAssignSchema = new Schema<IOrderAutoAssignDoc>(
  {
    admin: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: true,
      unique: true,
    },
    enabled: { type: Boolean, default: false },
    last_assigned_at: { type: Date, default: null },
    total_auto_assigned: { type: Number, default: 0 },
    updated_by: { type: Schema.Types.ObjectId, ref: "Admins" },
  },
  { timestamps: true },
);

OrderAutoAssignSchema.index({ enabled: 1, last_assigned_at: 1 });

export const OrderAutoAssignModel: Model<IOrderAutoAssignDoc> =
  mongoose.models.OrderAutoAssign ||
  mongoose.model<IOrderAutoAssignDoc>("OrderAutoAssign", OrderAutoAssignSchema);
