import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IExternalCustomerIdentity extends Document {
  _id: mongoose.Types.ObjectId;
  connected_store_id: mongoose.Types.ObjectId;
  external_customer_id: string;
  customer_id?: mongoose.Types.ObjectId;
  external_email?: string;
  external_phone?: string;
  last_seen_at: Date;
}

const externalCustomerIdentitySchema = new Schema<IExternalCustomerIdentity>(
  {
    connected_store_id: {
      type: Schema.Types.ObjectId,
      ref: "ConnectedStore",
      required: true,
      index: true,
    },
    external_customer_id: { type: String, required: true },
    customer_id: { type: Schema.Types.ObjectId, ref: "Customer" },
    external_email: String,
    external_phone: String,
    last_seen_at: { type: Date, required: true },
  },
  { timestamps: true },
);

externalCustomerIdentitySchema.index(
  { connected_store_id: 1, external_customer_id: 1 },
  { unique: true },
);

export const ExternalCustomerIdentityModel: Model<IExternalCustomerIdentity> =
  (mongoose.models.ExternalCustomerIdentity as Model<IExternalCustomerIdentity>) ||
  mongoose.model<IExternalCustomerIdentity>(
    "ExternalCustomerIdentity",
    externalCustomerIdentitySchema,
  );
