import mongoose, { Schema, type Document, type Model } from "mongoose";
export interface IStoreWebhook extends Document {
  _id: mongoose.Types.ObjectId;
  connected_store_id: mongoose.Types.ObjectId;
  topic: string;
  external_webhook_id: string;
  delivery_url: string;
  secret?: string;
  status: "active" | "paused" | "disabled" | "missing";
  last_delivery_at?: Date;
  last_verified_at?: Date;
}

const storeWebhookSchema = new Schema<IStoreWebhook>(
  {
    connected_store_id: {
      type: Schema.Types.ObjectId,
      ref: "ConnectedStore",
      required: true,
      index: true,
    },
    topic: { type: String, required: true },
    external_webhook_id: { type: String, required: true },
    delivery_url: { type: String, required: true },
    secret: {
      type: String,
      select: false,
    },
    status: {
      type: String,
      enum: ["active", "paused", "disabled", "missing"],
      default: "active",
    },
    last_delivery_at: Date,
    last_verified_at: Date,
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        const { secret: _secret, __v: _version, ...safe } = ret;
        return safe;
      },
    },
  },
);

storeWebhookSchema.index(
  { connected_store_id: 1, topic: 1 },
  { unique: true },
);
storeWebhookSchema.index(
  { connected_store_id: 1, external_webhook_id: 1 },
  { unique: true },
);

export const StoreWebhookModel: Model<IStoreWebhook> =
  (mongoose.models.StoreWebhook as Model<IStoreWebhook>) ||
  mongoose.model<IStoreWebhook>("StoreWebhook", storeWebhookSchema);
