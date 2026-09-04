import mongoose, { Document, Model, Schema } from "mongoose";
import { IHRSettings } from "../types/hr.types";

export const DEFAULT_HR_SETTINGS: Omit<
  IHRSettings,
  "_id" | "created_at" | "updated_at"
> = {
  timezone: "Asia/Dhaka",
  max_break_time: 30,
  max_breaks_per_day: 3,
  min_work_duration: 480,
  idle_threshold_minutes: 5,
  enable_idle_detection: true,
  heartbeat_interval_seconds: 30,
  work_start_time: "09:00",
  work_end_time: "18:00",
  working_days: [1, 2, 3, 4, 5],
  enable_break_warnings: true,
  enable_idle_warnings: true,
  warning_threshold_break: 80,
  warning_threshold_idle: 3,
  late_grace_minutes: 15,
  early_leave_grace_minutes: 15,
};
type SettingsDocument = IHRSettings & Document;
interface SettingsModel extends Model<IHRSettings> {
  getCurrentSettings(): Promise<SettingsDocument>;
  updateSettings(updates: Partial<IHRSettings>): Promise<SettingsDocument>;
}
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const schema = new Schema<IHRSettings, SettingsModel>(
  {
    timezone: { type: String, default: "Asia/Dhaka", trim: true },
    max_break_time: { type: Number, default: 30, min: 0, max: 240 },
    max_breaks_per_day: { type: Number, default: 3, min: 0, max: 20 },
    min_work_duration: { type: Number, default: 480, min: 0, max: 1440 },
    idle_threshold_minutes: { type: Number, default: 5, min: 1, max: 120 },
    enable_idle_detection: { type: Boolean, default: true },
    heartbeat_interval_seconds: {
      type: Number,
      default: 30,
      min: 15,
      max: 300,
    },
    work_start_time: { type: String, default: "09:00", match: timePattern },
    work_end_time: { type: String, default: "18:00", match: timePattern },
    working_days: {
      type: [Number],
      default: [1, 2, 3, 4, 5],
      validate: (days: number[]) =>
        days.length > 0 && days.every((day) => day >= 1 && day <= 7),
    },
    enable_break_warnings: { type: Boolean, default: true },
    enable_idle_warnings: { type: Boolean, default: true },
    warning_threshold_break: { type: Number, default: 80, min: 1, max: 100 },
    warning_threshold_idle: { type: Number, default: 3, min: 1, max: 120 },
    late_grace_minutes: { type: Number, default: 15, min: 0, max: 240 },
    early_leave_grace_minutes: { type: Number, default: 15, min: 0, max: 240 },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);
schema.statics.getCurrentSettings = async function () {
  return (await this.findOne()) || this.create(DEFAULT_HR_SETTINGS);
};
schema.statics.updateSettings = async function (updates) {
  const settings = await this.getCurrentSettings();
  Object.assign(settings, updates);
  return settings.save();
};
export const HRSettingsModel =
  (mongoose.models.HRSettings as unknown as SettingsModel | undefined) ||
  mongoose.model<IHRSettings, SettingsModel>("HRSettings", schema);
