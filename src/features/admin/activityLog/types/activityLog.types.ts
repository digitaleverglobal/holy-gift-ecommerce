import mongoose from "mongoose";

// TypeScript interface for ActivityLog
export interface IActivityLog {
  _id: mongoose.Types.ObjectId;
  user_id: mongoose.Types.ObjectId;
  role: string;
  action_type: string;
  entity_type: string;
  entity_id: string;
  description: string;
  ip_address: string;
  user_agent: string;
  device_info: {
    type: string;
    brand?: string;
    model?: string;
  };
  location_info: {
    city?: string;
    country?: string;
  };
  status: string;
  metadata?: Record<string, any>;
  created_at: Date;
  updated_at: Date;
}

export interface IActivityLogItem {
  _id: string;
  user_id: {
    name: string;
    email: string;
  };
  action_type: string;
  entity_type: string;
  entity_id: string;
  description: string;
  status: string;
  created_at: string;
}
