import mongoose, { type Document, Schema } from "mongoose";

export interface IPermission extends Document {
  _id: mongoose.Types.ObjectId;
  category_name: string;
  permission: string;
  createdAt: Date;
  updatedAt: Date;
}

const permissionSchema = new Schema<IPermission>({
  category_name: {
    type: String,
    required: true,
    trim: true,
  },
  permission: {
    type: String,
    required: true,
    trim: true,
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  toJSON: {
    transform: function(doc, ret: any) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

export const PermissionModel = mongoose.models.Permission || mongoose.model<IPermission>("Permission", permissionSchema);
