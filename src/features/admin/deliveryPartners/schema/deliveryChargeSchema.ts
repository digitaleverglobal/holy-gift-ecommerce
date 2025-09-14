import mongoose, { Schema, Document, Model } from "mongoose";

export interface IDeliveryCharge extends Document {
  location: "inside_dhaka" | "outside_dhaka";
  amount: number;
  refundable: boolean;
  status: "active" | "inactive";
  createdAt?: Date;
  updatedAt?: Date;
}

const allowedLocations = ["inside_dhaka", "outside_dhaka"] as const;

const DeliveryChargeSchema = new Schema<IDeliveryCharge>(
  {
    location: {
      type: String,
      required: true,
      enum: allowedLocations,
    },
    amount: { type: Number, required: true, min: 0 },
    refundable: { type: Boolean, required: true, default: false },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  { timestamps: true }
);

// Pre-save hook: limit to max 2 documents (one per location)
DeliveryChargeSchema.pre("save", async function (next) {
  const DeliveryChargeModel = mongoose.models
    .DeliveryCharge as Model<IDeliveryCharge>;

  // Check if location already exists
  const existing = await DeliveryChargeModel.findOne({
    location: this.location,
    _id: { $ne: this._id }, // exclude current doc if updating
  });

  if (existing) {
    return next(
      new Error(
        `Delivery charge for "${this.location}" already exists. Only one entry per location is allowed.`
      )
    );
  }

  // Optional: enforce only two total entries in collection
  const total = await DeliveryChargeModel.countDocuments();
  if (total >= 2 && !this.isNew) {
    return next(
      new Error(
        "You can only configure delivery charges for inside and outside Dhaka."
      )
    );
  }

  next();
});

export const DeliveryChargeModel: Model<IDeliveryCharge> =
  mongoose.models.DeliveryCharge ||
  mongoose.model<IDeliveryCharge>("DeliveryCharge", DeliveryChargeSchema);
