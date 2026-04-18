import mongoose, { Schema, Document } from "mongoose";

export interface IEchoReachIVRCall extends Document {
  _id: mongoose.Types.ObjectId;
  order_id: mongoose.Types.ObjectId;
  client_trans_id: number;
  msisdn: string;
  voice_id: number;
  vid: string;
  call_date: string;
  // Webhook-populated fields
  status: string | null;        // "1" success, "2" failed, "0" in progress
  call_received: string | null;
  response_code: string | null; // "1" confirm, "0" cancel, null = no response
  duration: number | null;
  voice_duration: number | null;
  billing_status: number | null;
  call_from: string | null;
  processed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const EchoReachIVRCallSchema = new Schema<IEchoReachIVRCall>(
  {
    order_id: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    client_trans_id: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },
    msisdn: { type: String, required: true },
    voice_id: { type: Number, required: true },
    vid: { type: String, required: true },
    call_date: { type: String, required: true },
    // Webhook fields
    status: { type: String, default: null },
    call_received: { type: String, default: null },
    response_code: { type: String, default: null },
    duration: { type: Number, default: null },
    voice_duration: { type: Number, default: null },
    billing_status: { type: Number, default: null },
    call_from: { type: String, default: null },
    processed: { type: Boolean, default: false, index: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret: any) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

EchoReachIVRCallSchema.index({ processed: 1, response_code: 1 });
EchoReachIVRCallSchema.index({ createdAt: -1 });

export const EchoReachIVRCallModel =
  mongoose.models.EchoReachIVRCall ||
  mongoose.model<IEchoReachIVRCall>("EchoReachIVRCall", EchoReachIVRCallSchema);
