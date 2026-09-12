import mongoose, { Schema } from "mongoose";

const ApiSecretSchema = new Schema(
  {
    secretHash: { type: String, required: true, unique: true, select: false },
    encryptedSecret: { type: String, select: false },
    preview: { type: String },
    createdBy: { type: Schema.Types.ObjectId, ref: "Admin", required: true },
  },
  { timestamps: true },
);

// Development hot reload can retain the original hash-only model. Add newly
// introduced paths to that cached schema before constructing any documents;
// otherwise Mongoose silently strips the preview and encrypted value.
const cachedModel = mongoose.models.ApiSecret;
if (cachedModel) {
  for (const field of ["preview", "encryptedSecret"] as const) {
    if (!cachedModel.schema.path(field)) {
      cachedModel.schema.add({ [field]: ApiSecretSchema.obj[field] });
    }
  }
}

export const ApiSecretModel =
  mongoose.models.ApiSecret || mongoose.model("ApiSecret", ApiSecretSchema);
