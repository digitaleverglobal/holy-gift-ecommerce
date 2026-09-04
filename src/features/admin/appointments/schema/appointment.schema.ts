import { Schema, model, models, Types } from "mongoose";

export interface IAppointment {
  name: string;
  phone: string;
  appointment_date: Date;
  serial: string;
  serial_number?: number;
  payment?: number;
  note?: string;
  created_by?: Types.ObjectId;
}

const AppointmentSchema = new Schema<IAppointment>(
  {
    name: { type: String, required: true, index: true },
    phone: { type: String, required: true, index: true },
    appointment_date: { type: Date, required: true, index: true },
    serial: { type: String, required: true, unique: true },
    serial_number: { type: Number, required: true, index: true },
    payment: { type: Number, default: 0 },
    note: { type: String },
    created_by: { type: Schema.Types.ObjectId, ref: "Admins" },
  },
  { timestamps: true },
);

// Indexes for searching
AppointmentSchema.index({ name: 1 });
AppointmentSchema.index({ phone: 1 });
AppointmentSchema.index({ serial: 1 });
AppointmentSchema.index({ appointment_date: 1 });

export const AppointmentModel =
  models.Appointment || model<IAppointment>("Appointment", AppointmentSchema);
