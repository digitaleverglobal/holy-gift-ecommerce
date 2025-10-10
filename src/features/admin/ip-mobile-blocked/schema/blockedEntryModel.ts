import mongoose, { Schema, Model } from "mongoose";

export interface IBlockedEntry {
  _id?: string;
  type: "ip" | "mobile";
  value: string; // IP address or mobile number
  note?: string;
  createdAt?: Date;
  updatedAt?: Date;
  createdBy?: mongoose.Types.ObjectId;
}

const BlockedEntrySchema = new Schema<IBlockedEntry>(
  {
    type: {
      type: String,
      enum: ["ip", "mobile"],
      required: true,
    },
    value: {
      type: String,
      required: true,
      trim: true,
    },
    note: {
      type: String,
      maxlength: 500,
      trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
    },
  },
  {
    timestamps: true,
  }
);

// Create compound index for type and value to ensure uniqueness
BlockedEntrySchema.index({ type: 1, value: 1 }, { unique: true });

// Add text index for search functionality
BlockedEntrySchema.index({ value: "text", note: "text" });

// Validation middleware
BlockedEntrySchema.pre("validate", function (next) {
  if (this.type === "ip") {
    // Basic IP validation (IPv4)
    const ipRegex =
      /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    if (!ipRegex.test(this.value)) {
      return next(new Error("Invalid IP address format"));
    }
  } else if (this.type === "mobile") {
    // Basic mobile number validation (Bangladesh format)
    const mobileRegex = /^(?:\+880|880|0)?1[3-9]\d{8}$/;
    if (!mobileRegex.test(this.value)) {
      return next(new Error("Invalid mobile number format"));
    }
    // Normalize mobile number to standard format
    this.value = this.value.replace(/^(?:\+880|880|0)/, "0");
  }
  next();
});

export const BlockedEntryModel: Model<IBlockedEntry> =
  mongoose.models.BlockedEntry ||
  mongoose.model<IBlockedEntry>("BlockedEntry", BlockedEntrySchema);
