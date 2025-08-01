import mongoose, { type Document, Schema } from "mongoose";

export interface IRole extends Document {
  _id: mongoose.Types.ObjectId;
  role_name: string;
  permissions: mongoose.Types.ObjectId[]; // Array of permission IDs
  status: 'active' | 'inactive';
  created_at: Date;
  updated_at: Date;
}

const roleSchema = new Schema<IRole>({
  role_name: {
    type: String,
    required: [true, "Role name is required"],
    unique: true,
    trim: true,
    minlength: [2, "Role name must be at least 2 characters"],
    maxlength: [50, "Role name cannot exceed 50 characters"],
  },
  permissions: [{
    type: Schema.Types.ObjectId,
    ref: 'Permission',
    required: true,
  }],
  status: {
    type: String,
    enum: {
      values: ['active', 'inactive'],
      message: "Status must be either 'active' or 'inactive'"
    },
    default: 'active',
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  toJSON: {
    transform: function(doc, ret: any) {
      ret.id = ret._id;
      delete ret._id;
      if (ret.__v !== undefined) {
        delete ret.__v;
      }
      return ret;
    }
  }
});

// Indexes for better performance
roleSchema.index({ role_name: 1 });
roleSchema.index({ status: 1 });
roleSchema.index({ created_at: -1 });

// Static methods
roleSchema.statics.findByRoleName = function(roleName: string) {
  return this.findOne({ role_name: roleName.toLowerCase() });
};

roleSchema.statics.findActiveRoles = function() {
  return this.find({ status: 'active' }).populate('permissions');
};

export const RoleModel = mongoose.models.Role || mongoose.model<IRole>("Role", roleSchema);
