import mongoose, { Document, Schema, Model } from "mongoose";

export interface IEchoReachSettings extends Document {
  _id: mongoose.Types.ObjectId;
  enabled: boolean;
  email: string;
  password: string;
  vid: string;
  wait_sec: number;
  global_voice_id: number | null;
  global_voice_title: string | null;
  global_voice_file_url: string | null;
  token: string | null;
  token_expires_at: Date | null;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

interface IEchoReachSettingsModel extends Model<IEchoReachSettings> {
  getCurrentSettings(): Promise<IEchoReachSettings>;
}

const EchoReachSettingsSchema = new Schema<IEchoReachSettings>(
  {
    enabled: { type: Boolean, default: false },
    email: { type: String, default: "" },
    password: { type: String, default: "" },
    vid: { type: String, default: "" },
    wait_sec: { type: Number, default: 5 },
    global_voice_id: { type: Number, default: null },
    global_voice_title: { type: String, default: null },
    global_voice_file_url: { type: String, default: null },
    token: { type: String, default: null },
    token_expires_at: { type: Date, default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: "Admins" },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

EchoReachSettingsSchema.index({ createdAt: -1 });

EchoReachSettingsSchema.statics.getCurrentSettings = async function () {
  let settings = await this.findOne().sort({ updatedAt: -1 });
  if (!settings) {
    settings = await this.create({
      enabled: false,
      email: "",
      password: "",
      vid: "",
      wait_sec: 5,
    });
  }
  return settings;
};

export const EchoReachSettingsModel =
  (mongoose.models.EchoReachSettings as IEchoReachSettingsModel) ||
  mongoose.model<IEchoReachSettings, IEchoReachSettingsModel>(
    "EchoReachSettings",
    EchoReachSettingsSchema
  );
