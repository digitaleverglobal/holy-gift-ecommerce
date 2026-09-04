import mongoose, { Schema, type Document } from "mongoose";

export interface IEmployeeRequest extends Document {
  // Submitted by employee
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: Date;
  nationalId?: string;
  address: string;
  positionApplied: string;
  department: string;
  expectedJoiningDate?: Date;
  username?: string;
  password: string;
  image?: string;
  cvUrl?: string;

  // Status tracking
  status: "pending" | "approved" | "rejected";

  // Assigned by admin during approval
  assignedRole?: Schema.Types.ObjectId;
  basicSalary?: number;
  approvedBy?: Schema.Types.ObjectId;
  approvedAt?: Date;
  rejectionReason?: string;

  // Link to created admin account
  createdAdminId?: Schema.Types.ObjectId;

  createdAt: Date;
  updatedAt: Date;
}
