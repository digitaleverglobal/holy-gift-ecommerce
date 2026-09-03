import { Schema, model, models } from "mongoose";

export interface ISerialSetting {
  prefix?: string;
  digits: number;
  start_from: number;
  reset: "everyday" | "never";
  last_number: number;
  last_reset_at?: Date;
}

const SerialSettingSchema = new Schema<ISerialSetting>(
  {
    prefix: { type: String, default: "" },
    digits: { type: Number, default: 4 },
    start_from: { type: Number, default: 1 },
    reset: { type: String, enum: ["everyday", "never"], default: "never" },
    last_number: { type: Number, default: 0 },
    last_reset_at: { type: Date },
  },
  {
    timestamps: true,
  },
);

// single document collection, ensure index for quick lookup
SerialSettingSchema.index({ updatedAt: -1 });

export const SerialSettingModel =
  models.AppointmentSerialSetting ||
  model<ISerialSetting>("AppointmentSerialSetting", SerialSettingSchema);
