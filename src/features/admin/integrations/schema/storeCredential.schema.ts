import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IStoreCredential extends Document {
  _id: mongoose.Types.ObjectId;
  connected_store_id: mongoose.Types.ObjectId;
  credential_type: "woocommerce_oauth1" | "shopify_offline_access_token";
  consumer_key?: string;
  consumer_secret?: string;
  access_token?: string;
  refresh_token?: string;
  scopes: string[];
  expires_at?: Date;
  refresh_token_expires_at?: Date;
  external_key_id?: string;
  permissions: "read" | "write" | "read_write";
  verified_at?: Date;
  rotated_at?: Date;
  revoked_at?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const storeCredentialSchema = new Schema<IStoreCredential>(
  {
    connected_store_id: {
      type: Schema.Types.ObjectId,
      ref: "ConnectedStore",
      required: true,
      unique: true,
      index: true,
    },
    credential_type: {
      type: String,
      enum: ["woocommerce_oauth1", "shopify_offline_access_token"],
      default: "woocommerce_oauth1",
      required: true,
    },
    consumer_key: {
      type: String,
      select: false,
    },
    consumer_secret: {
      type: String,
      select: false,
    },
    access_token: { type: String, select: false },
    refresh_token: { type: String, select: false },
    scopes: { type: [String], default: [] },
    expires_at: Date,
    refresh_token_expires_at: Date,
    external_key_id: String,
    permissions: {
      type: String,
      enum: ["read", "write", "read_write"],
      required: true,
    },
    verified_at: Date,
    rotated_at: Date,
    revoked_at: Date,
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        const {
          consumer_key: _key,
          consumer_secret: _secret,
          access_token: _accessToken,
          refresh_token: _refreshToken,
          __v: _version,
          ...safe
        } = ret;
        return safe;
      },
    },
  },
);

export const StoreCredentialModel: Model<IStoreCredential> =
  (mongoose.models.StoreCredential as Model<IStoreCredential>) ||
  mongoose.model<IStoreCredential>("StoreCredential", storeCredentialSchema);
