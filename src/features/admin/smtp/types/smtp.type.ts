import { Types } from "mongoose";

export interface ISMTPConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
  from_name: string;
  from_email: string;
  reply_to?: string;
  is_active: boolean;
  created_by?: Types.ObjectId; // Reference to AdminUser
  createdAt?: Date;
  updatedAt?: Date;
}
