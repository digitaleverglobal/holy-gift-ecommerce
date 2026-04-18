import mongoose, { Schema, Model, Document } from "mongoose";

// Interface for an Order Payment document
export interface IOrderPayment {
  _id?: mongoose.Types.ObjectId;
  order_id: mongoose.Types.ObjectId; // relation to Order
  amount: number;
  payment_method: string; // e.g. 'cash', 'bkash', 'nagad', 'card'
  note?: string; // optional internal note
  created_by?: mongoose.Types.ObjectId; // who recorded the payment (Admin)
  createdAt: Date;
  updatedAt: Date;
}

export interface IOrderPaymentDoc extends Omit<IOrderPayment, "_id">, Document {
  _id: mongoose.Types.ObjectId;
}

const OrderPaymentSchema = new Schema<IOrderPaymentDoc>(
  {
    order_id: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    payment_method: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    note: {
      type: String,
      maxlength: 2000,
      trim: true,
    },
    created_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for common queries: recent payments per order
OrderPaymentSchema.index({ order_id: 1, createdAt: -1 });

// Static helper to get payments for an order
OrderPaymentSchema.statics.findByOrderId = function (
  orderId: string | mongoose.Types.ObjectId
) {
  return this.find({ order_id: orderId }).sort({ createdAt: -1 });
};

export const OrderPaymentModel: Model<IOrderPaymentDoc> =
  mongoose.models.OrderPayment ||
  mongoose.model<IOrderPaymentDoc>("OrderPayment", OrderPaymentSchema);

export default OrderPaymentModel;
