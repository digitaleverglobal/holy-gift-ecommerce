import mongoose, { Schema, Document } from "mongoose";

export interface IEchoReachProductVoice extends Document {
  _id: mongoose.Types.ObjectId;
  product_id: mongoose.Types.ObjectId;
  variant_id: mongoose.Types.ObjectId | null;
  product_name: string;
  variant_label: string;
  voice_id: number;
  voice_title: string;
  voice_file_url: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const EchoReachProductVoiceSchema = new Schema<IEchoReachProductVoice>(
  {
    product_id: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    variant_id: {
      type: Schema.Types.ObjectId,
      ref: "ProductVariant",
      default: null,
    },
    product_name: { type: String, required: true },
    variant_label: { type: String, default: "Base" },
    voice_id: { type: Number, required: true },
    voice_title: { type: String, required: true },
    voice_file_url: { type: String, default: "" },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: true,
    },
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

// A variant can only have one voice mapping
EchoReachProductVoiceSchema.index(
  { product_id: 1, variant_id: 1 },
  { unique: true }
);
EchoReachProductVoiceSchema.index({ createdAt: -1 });

export const EchoReachProductVoiceModel =
  mongoose.models.EchoReachProductVoice ||
  mongoose.model<IEchoReachProductVoice>(
    "EchoReachProductVoice",
    EchoReachProductVoiceSchema
  );
