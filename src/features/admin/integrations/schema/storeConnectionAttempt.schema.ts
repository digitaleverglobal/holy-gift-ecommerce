import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IStoreConnectionAttempt extends Document {
  _id: mongoose.Types.ObjectId;
  token_hash: string;
  connected_store_id: mongoose.Types.ObjectId;
  normalized_url: string;
  initiated_by: mongoose.Types.ObjectId;
  status: "pending" | "credentials_received" | "completed" | "denied" | "expired";
  expires_at: Date;
  consumed_at?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const storeConnectionAttemptSchema = new Schema<IStoreConnectionAttempt>(
  {
    token_hash: { type: String, required: true, unique: true, index: true },
    connected_store_id: {
      type: Schema.Types.ObjectId,
      ref: "ConnectedStore",
      required: true,
      index: true,
    },
    normalized_url: { type: String, required: true },
    initiated_by: { type: Schema.Types.ObjectId, ref: "Admins", required: true },
    status: {
      type: String,
      enum: ["pending", "credentials_received", "completed", "denied", "expired"],
      default: "pending",
    },
    expires_at: { type: Date, required: true },
    consumed_at: Date,
  },
  { timestamps: true },
);

storeConnectionAttemptSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

export const StoreConnectionAttemptModel: Model<IStoreConnectionAttempt> =
  (mongoose.models.StoreConnectionAttempt as Model<IStoreConnectionAttempt>) ||
  mongoose.model<IStoreConnectionAttempt>(
    "StoreConnectionAttempt",
    storeConnectionAttemptSchema,
  );
