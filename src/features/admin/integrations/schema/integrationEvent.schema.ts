import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IIntegrationEvent extends Document {
  _id: mongoose.Types.ObjectId;
  connected_store_id: mongoose.Types.ObjectId;
  platform: "woocommerce" | "shopify" | "custom";
  direction: "inbound" | "outbound";
  event_key: string;
  event_type: string;
  external_resource_id?: string;
  webhook_id?: string;
  delivery_id?: string;
  source_url?: string;
  content_type?: string;
  signature?: string;
  signature_valid: boolean;
  raw_payload: Buffer;
  parsed_payload?: unknown;
  payload_hash: string;
  payload_size: number;
  status:
    | "received"
    | "queued"
    | "processing"
    | "succeeded"
    | "failed"
    | "rejected"
    | "dead_letter";
  receipt_count: number;
  first_received_at: Date;
  last_received_at: Date;
  attempt_count: number;
  available_at?: Date;
  processed_at?: Date;
  processing_result?:
    | "processed"
    | "ignored_store_inactive"
    | "ignored_product_inactive";
  processing_message?: string;
  error_code?: string;
  error_message?: string;
  expires_at?: Date;
}

const integrationEventSchema = new Schema<IIntegrationEvent>(
  {
    connected_store_id: {
      type: Schema.Types.ObjectId,
      ref: "ConnectedStore",
      required: true,
      index: true,
    },
    platform: {
      type: String,
      enum: ["woocommerce", "shopify", "custom"],
      required: true,
    },
    direction: { type: String, enum: ["inbound", "outbound"], required: true },
    event_key: { type: String, required: true },
    event_type: { type: String, required: true, index: true },
    external_resource_id: String,
    webhook_id: String,
    delivery_id: String,
    source_url: String,
    content_type: String,
    signature: { type: String, select: false },
    signature_valid: { type: Boolean, required: true, index: true },
    raw_payload: { type: Buffer, required: true, select: false },
    parsed_payload: { type: Schema.Types.Mixed },
    payload_hash: { type: String, required: true },
    payload_size: { type: Number, required: true },
    status: {
      type: String,
      enum: [
        "received",
        "queued",
        "processing",
        "succeeded",
        "failed",
        "rejected",
        "dead_letter",
      ],
      required: true,
      index: true,
    },
    receipt_count: { type: Number, default: 1, min: 1 },
    first_received_at: { type: Date, required: true },
    last_received_at: { type: Date, required: true },
    attempt_count: { type: Number, default: 0, min: 0 },
    available_at: Date,
    processed_at: Date,
    processing_result: {
      type: String,
      enum: ["processed", "ignored_store_inactive", "ignored_product_inactive"],
    },
    processing_message: { type: String, maxlength: 1000 },
    error_code: { type: String, maxlength: 100 },
    error_message: { type: String, maxlength: 2000 },
    expires_at: Date,
  },
  { timestamps: true },
);

integrationEventSchema.index(
  { connected_store_id: 1, direction: 1, event_key: 1 },
  { unique: true },
);
integrationEventSchema.index({
  connected_store_id: 1,
  status: 1,
  createdAt: 1,
});
integrationEventSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

export const IntegrationEventModel: Model<IIntegrationEvent> =
  (mongoose.models.IntegrationEvent as Model<IIntegrationEvent>) ||
  mongoose.model<IIntegrationEvent>("IntegrationEvent", integrationEventSchema);
