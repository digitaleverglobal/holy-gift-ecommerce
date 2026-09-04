import mongoose, { Model, Schema, Types } from "mongoose";
import type {
  BreakType,
  IBreakSession,
  IEmployeeSession,
} from "../types/hr.types";
import { calculateDurationTotals, intervalMinutes } from "../lib/time";
export interface EmployeeSessionDocument
  extends Omit<IEmployeeSession, "_id" | "admin_id"> {
  _id: Types.ObjectId;
  admin_id: Types.ObjectId;
  save(): Promise<this>;
}
interface SessionModel extends Model<EmployeeSessionDocument> {
  getActiveSession(adminId: string): Promise<EmployeeSessionDocument | null>;
}
const breakSchema = new Schema<IBreakSession>({
  break_type: {
    type: String,
    enum: ["break", "pause", "idle"],
    required: true,
  },
  start_time: { type: Date, required: true },
  end_time: { type: Date, default: null },
  duration: { type: Number, default: 0, min: 0 },
  reason: { type: String, trim: true, maxlength: 500 },
  auto_created: { type: Boolean, default: false },
});
const deviceSchema = new Schema(
  {
    type: { type: String, default: "unknown" },
    brand: { type: String },
    model: { type: String },
  },
  { _id: false },
);
const schema = new Schema<EmployeeSessionDocument, SessionModel>(
  {
    admin_id: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: true,
      index: true,
    },
    day_key: { type: String, required: true, index: true },
    timezone: { type: String, required: true },
    login_time: { type: Date, required: true },
    logout_time: { type: Date, default: null },
    last_heartbeat_at: { type: Date, required: true },
    status: {
      type: String,
      enum: ["active", "paused", "on_break", "completed", "incomplete"],
      required: true,
      index: true,
    },
    active_lock: { type: String },
    total_work_duration: { type: Number, default: 0, min: 0 },
    total_break_duration: { type: Number, default: 0, min: 0 },
    total_idle_duration: { type: Number, default: 0, min: 0 },
    ip_address: { type: String, required: true },
    user_agent: { type: String, required: true },
    device_info: { type: deviceSchema, required: true },
    break_sessions: { type: [breakSchema], default: [] },
    notes: { type: String, trim: true, maxlength: 1000 },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    optimisticConcurrency: true,
  },
);
schema.index({ active_lock: 1 }, { unique: true, sparse: true });
schema.index({ admin_id: 1, day_key: 1, login_time: 1 });
schema.statics.getActiveSession = function (adminId: string) {
  return this.findOne({ admin_id: adminId, active_lock: adminId });
};
export function calculateSessionTotals(
  session: Pick<
    EmployeeSessionDocument,
    "login_time" | "logout_time" | "break_sessions"
  >,
  at = new Date(),
) {
  return calculateDurationTotals(
    new Date(session.login_time),
    session.logout_time ? new Date(session.logout_time) : null,
    session.break_sessions,
    at,
  );
}
export function closeOpenInterval(session: EmployeeSessionDocument, at: Date) {
  const item = session.break_sessions.find((entry) => !entry.end_time);
  if (item) {
    item.end_time = at;
    item.duration = intervalMinutes(new Date(item.start_time), at);
  }
}
export function addInterval(
  session: EmployeeSessionDocument,
  type: BreakType,
  at: Date,
  reason?: string,
  autoCreated = false,
) {
  session.break_sessions.push({
    break_type: type,
    start_time: at,
    end_time: null,
    duration: 0,
    reason,
    auto_created: autoCreated,
  });
}
export const EmployeeSessionModel =
  (mongoose.models.EmployeeSession as SessionModel | undefined) ||
  mongoose.model<EmployeeSessionDocument, SessionModel>(
    "EmployeeSession",
    schema,
  );
