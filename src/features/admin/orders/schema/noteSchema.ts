import mongoose, { Schema, Model, Document } from "mongoose";

// Note types found in the order model and additional system notes
export const NOTE_TYPES = [
  "order_note", // General order notes
  "staff_note", // Internal staff communication
  "packaging_note", // Packing instructions
  "customer_note", // Customer-related notes
  "return_note", // Return-related notes
  "payment_note", // Payment-related notes
  "courier_note", // Courier-related notes
  "status_note", // Status change notes
  // "system_note", // System-generated notes
  // "admin_note", // Admin notes
  "follow_up_note", // Follow-up notes
  "complaint_note", // Customer complaint notes
  "delivery_note", // Delivery instructions
  "special_note", // Special handling notes
] as const;

export const NOTE_PRIORITY = ["low", "normal", "high", "urgent"] as const;

export const NOTE_STATUS = ["active", "archived", "deleted"] as const;

export interface IOrderNote {
  _id?: mongoose.Types.ObjectId;
  order_id: mongoose.Types.ObjectId;
  note_type: (typeof NOTE_TYPES)[number];
  content: string;
  status: (typeof NOTE_STATUS)[number];

  // User tracking
  created_by: mongoose.Types.ObjectId; // User who created the note
  updated_by?: mongoose.Types.ObjectId; // User who last updated the note

  createdAt: Date;
  updatedAt: Date;
}

export interface IOrderNoteDoc extends IOrderNote, Document {
  _id: mongoose.Types.ObjectId;
}

// Order Note Schema - Simplified to match interface
const OrderNoteSchema = new Schema<IOrderNoteDoc>(
  {
    order_id: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },

    note_type: {
      type: String,
      enum: NOTE_TYPES,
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
      enum: NOTE_STATUS,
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
OrderNoteSchema.index({
  content: "text",
});

// Virtual for getting note creator details
OrderNoteSchema.virtual("creator", {
  ref: "Admins",
  localField: "created_by",
  foreignField: "_id",
  justOne: true,
});

// Pre-save middleware to set updated_by
OrderNoteSchema.pre("save", function (next) {
  if (this.isModified() && !this.isNew) {
    this.updated_by = this.created_by; // You might want to get this from context
  }
  next();
});

// Static methods
OrderNoteSchema.statics.findByOrderId = function (
  orderId: string | mongoose.Types.ObjectId
) {
  return this.find({ order_id: orderId, status: "active" }).sort({
    createdAt: -1,
  });
};

OrderNoteSchema.statics.findByType = function (
  orderId: string | mongoose.Types.ObjectId,
  noteType: string
) {
  return this.find({
    order_id: orderId,
    note_type: noteType,
    status: "active",
  }).sort({ createdAt: -1 });
};

OrderNoteSchema.statics.findPendingNotes = function (
  userId?: string | mongoose.Types.ObjectId
) {
  const query: any = {
    status: "active",
  };

  if (userId) {
    query.created_by = userId;
  }

  return this.find(query).sort({ createdAt: -1 });
};

// Instance methods
OrderNoteSchema.methods.archive = function () {
  this.status = "archived";
  return this.save();
};

export const OrderNoteModel: Model<IOrderNoteDoc> =
  mongoose?.models?.OrderNote ||
  mongoose.model<IOrderNoteDoc>("OrderNote", OrderNoteSchema);

// Helper functions for creating specific note types
export class OrderNoteHelper {
  static async createOrderNote(data: {
    order_id: string | mongoose.Types.ObjectId;
    content: string;
    created_by: string | mongoose.Types.ObjectId;
  }) {
    return OrderNoteModel.create({
      ...data,
      note_type: "order_note",
    });
  }

  static async createStaffNote(data: {
    order_id: string | mongoose.Types.ObjectId;
    content: string;
    created_by: string | mongoose.Types.ObjectId;
  }) {
    return OrderNoteModel.create({
      ...data,
      note_type: "staff_note",
    });
  }

  static async createPackagingNote(data: {
    order_id: string | mongoose.Types.ObjectId;
    content: string;
    created_by: string | mongoose.Types.ObjectId;
  }) {
    return OrderNoteModel.create({
      ...data,
      note_type: "packaging_note",
    });
  }

  static async createCourierNote(data: {
    order_id: string | mongoose.Types.ObjectId;
    content: string;
    created_by: string | mongoose.Types.ObjectId;
  }) {
    return OrderNoteModel.create({
      ...data,
      note_type: "courier_note",
    });
  }

  static async createCustomerNote(data: {
    order_id: string | mongoose.Types.ObjectId;
    content: string;
    created_by: string | mongoose.Types.ObjectId;
  }) {
    return OrderNoteModel.create({
      ...data,
      note_type: "customer_note",
    });
  }

  static async createStatusNote(data: {
    order_id: string | mongoose.Types.ObjectId;
    content: string;
    created_by: string | mongoose.Types.ObjectId;
  }) {
    return OrderNoteModel.create({
      ...data,
      note_type: "status_note",
    });
  }

  static async createSystemNote(data: {
    order_id: string | mongoose.Types.ObjectId;
    content: string;
    created_by: string | mongoose.Types.ObjectId;
  }) {
    return OrderNoteModel.create({
      ...data,
      note_type: "system_note",
    });
  }

  static async getOrderNotesSummary(orderId: string | mongoose.Types.ObjectId) {
    const pipeline = [
      {
        $match: {
          order_id: new mongoose.Types.ObjectId(orderId.toString()),
          status: "active",
        },
      },
      {
        $group: {
          _id: "$note_type",
          count: { $sum: 1 },
          latest: { $max: "$createdAt" },
        },
      },
    ];

    return OrderNoteModel.aggregate(pipeline);
  }
}

export default OrderNoteModel;
