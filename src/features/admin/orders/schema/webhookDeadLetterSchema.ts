import mongoose, { Schema, Model, Document } from "mongoose";

// Courier webhook payloads that could not be processed because of a bug on our
// side. They are kept here (instead of answering 5xx, which makes the courier
// retry and eventually pause the endpoint) so they can be replayed later.
export interface IWebhookDeadLetter {
  provider: "steadfast";
  error_message: string;
  payload?: unknown;
  resolved: boolean;
  received_at: Date;
}

export interface IWebhookDeadLetterDoc extends IWebhookDeadLetter, Document {}

const WebhookDeadLetterSchema = new Schema<IWebhookDeadLetterDoc>(
  {
    provider: {
      type: String,
      enum: ["steadfast"],
      required: true,
      index: true,
    },
    error_message: { type: String, default: "" },
    payload: { type: Schema.Types.Mixed },
    resolved: { type: Boolean, default: false, index: true },
    received_at: { type: Date, default: Date.now, required: true },
  },
  { timestamps: true }
);

export const WebhookDeadLetterModel: Model<IWebhookDeadLetterDoc> =
  mongoose.models.WebhookDeadLetter ||
  mongoose.model<IWebhookDeadLetterDoc>(
    "WebhookDeadLetter",
    WebhookDeadLetterSchema
  );
