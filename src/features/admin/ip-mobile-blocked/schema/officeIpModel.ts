import mongoose, { Document, Schema } from "mongoose";

export interface IOfficeIp extends Document {
  _id: mongoose.Types.ObjectId;
  ip_address: string;
  description?: string;
  is_active: boolean;
  createdBy: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const OfficeIpSchema = new Schema<IOfficeIp>(
  {
    ip_address: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: function (ip: string) {
          // IPv4 validation
          const ipv4Regex =
            /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
          return ipv4Regex.test(ip);
        },
        message: "Please enter a valid IPv4 address",
      },
    },
    description: {
      type: String,
      maxlength: 500,
      trim: true,
    },
    is_active: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for better performance - define indexes explicitly here only
OfficeIpSchema.index({ ip_address: 1 }, { unique: true });
OfficeIpSchema.index({ is_active: 1 });
OfficeIpSchema.index({ createdBy: 1 });
OfficeIpSchema.index({ createdAt: -1 });

// Virtual for creator information
OfficeIpSchema.virtual("creator", {
  ref: "Admin",
  localField: "createdBy",
  foreignField: "_id",
  justOne: true,
});

// Virtual for updater information
OfficeIpSchema.virtual("updater", {
  ref: "Admin",
  localField: "updatedBy",
  foreignField: "_id",
  justOne: true,
});

export const OfficeIpModel =
  mongoose.models.OfficeIp ||
  mongoose.model<IOfficeIp>("OfficeIp", OfficeIpSchema);
