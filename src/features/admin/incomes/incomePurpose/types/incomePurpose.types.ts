import mongoose, { type Document } from "mongoose";

export interface IIncomePurpose extends Document {
  _id: mongoose.Types.ObjectId;
  purpose: string;
  created_at: Date;
  updated_at: Date;
}

export interface IncomePurposeResponse {
  id: string;
  purpose: string;
  created_at: string;
  updated_at: string;
}

export interface IncomePurposeSummary {
  total_purposes: number;
  recent_purposes: number;
}

export interface IPurpose {
  _id: string;
  purpose: string;
  created_at: string;
  updated_at: string;
}
