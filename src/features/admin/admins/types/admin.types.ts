import { IRole } from "./../../role/types/role.types";
import mongoose, { Schema, type Document } from "mongoose";

export interface IAdmin extends Document {
  _id: mongoose.Types.ObjectId;
  email: string;
  password: string;
  name?: string;
  role: "superadmin" | "admin";
  admin_role?: Schema.Types.ObjectId | IRole;
  phone?: string;
  address?: string;
  image?: string;
  isActive: boolean;
  lastLogin?: Date;
  // Agent incentive fields
  current_agent_type?: "CS" | "TS" | null;
  agent_status?: "active" | "inactive";
  basic_salary?: number;
  /** Unique employee ID/code assigned at approval or via employee pages */
  employee_id?: string;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}
