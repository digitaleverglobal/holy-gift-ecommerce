import mongoose, { type Document } from "mongoose";

export interface IAttributeItem extends Document {
  _id: mongoose.Types.ObjectId;
  item_name: string;
  attribute_id: mongoose.Types.ObjectId;
  created_at: Date;
  updated_at: Date;
}
