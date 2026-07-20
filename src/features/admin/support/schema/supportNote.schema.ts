import mongoose, { Schema, Model, Document } from "mongoose";

// Support Note Schema - Simple notes for support tickets
export interface ISupportNote {
  _id?: mongoose.Types.ObjectId;
  support_id: mongoose.Types.ObjectId;
  content: string;
  status: "active" | "archived" | "deleted";

  // User tracking
  created_by: mongoose.Types.ObjectId; // User who created the note
  updated_by?: mongoose.Types.ObjectId; // User who last updated the note

  createdAt: Date;
  updatedAt: Date;
}

export interface ISupportNoteDoc extends ISupportNote, Document {
  _id: mongoose.Types.ObjectId;
}

// Support Note Schema
const SupportNoteSchema = new Schema<ISupportNoteDoc>(
  {
    support_id: {
      type: Schema.Types.ObjectId,
      ref: "Support",
      required: true,
      index: true,
    },

    content: {
      type: String,
      required: true,
      maxlength: 5000,
      trim: true,
    },

    status: {
      type: String,
      enum: ["active", "archived", "deleted"],
      default: "active",
      index: true,
    },

    // User tracking
    created_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: true,
      index: true,
    },

    updated_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Text search index for content
SupportNoteSchema.index({
  content: "text",
});

// Virtual for getting note creator details
SupportNoteSchema.virtual("creator", {
  ref: "Admins",
  localField: "created_by",
  foreignField: "_id",
  justOne: true,
});

// Static methods
SupportNoteSchema.statics.findBySupportId = function (
  supportId: string | mongoose.Types.ObjectId
) {
  return this.find({ support_id: supportId, status: "active" }).sort({
    createdAt: -1,
  });
};

// Instance methods
SupportNoteSchema.methods.archive = function () {
  this.status = "archived";
  return this.save();
};

export const SupportNoteModel: Model<ISupportNoteDoc> =
  mongoose?.models?.SupportNote ||
  mongoose.model<ISupportNoteDoc>("SupportNote", SupportNoteSchema);

export default SupportNoteModel;
