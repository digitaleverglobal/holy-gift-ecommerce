import mongoose, { Schema, Document } from "mongoose";
import bcrypt from "bcryptjs";

export interface ICustomerUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  phone: string;
  email?: string;
  password: string;
  photo?: string;
  address: string;
  district: string;
  thana: string;
  role: "customer";
  status: "active" | "suspended" | "inactive" | "blocked";
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const customerUserSchema = new Schema<ICustomerUser>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters long"],
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    phone: {
      type: String,
      required: [true, "Phone is required"],
      unique: true,
      trim: true,
      match: [/^01[3-9]\d{8}$/, "Please enter a valid Bangladesh phone number"],
    },
    email: {
      type: String,
      required: false,
      unique: true,
      sparse: true, // Allow multiple null values
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please enter a valid email",
      ],
    },
    photo: {
      type: String,
      required: false,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters long"],
      select: false, // Don't include password in queries by default
    },
    address: {
      type: String,
      required: [true, "Address is required"],
      trim: true,
      minlength: [5, "Address must be at least 5 characters long"],
      maxlength: [500, "Address cannot exceed 500 characters"],
    },
    district: {
      type: String,
      required: [true, "District is required"],
      trim: true,
    },
    thana: {
      type: String,
      required: [true, "Thana is required"],
      trim: true,
    },
    role: {
      type: String,
      enum: ["customer"],
      default: "customer",
      immutable: true,
    },
    status: {
      type: String,
      enum: {
        values: ["active", "suspended", "inactive", "blocked"],
        message: "Status must be one of: active, suspended, inactive, blocked",
      },
      default: "active",
    },
    lastLogin: {
      type: Date,
      required: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete (ret as any).__v;
        delete (ret as any).password;
        return ret;
      },
    },
  }
);

// Indexes
customerUserSchema.index({ phone: 1 });
customerUserSchema.index({ email: 1 }, { sparse: true });
customerUserSchema.index({ status: 1 });
customerUserSchema.index({ createdAt: -1 });

// Pre-save middleware to hash password
customerUserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Instance method to compare password
customerUserSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Prevent duplicate model compilation
export const CustomerUserModel =
  mongoose.models.CustomerUser ||
  mongoose.model<ICustomerUser>("CustomerUser", customerUserSchema);
