import mongoose, { type Document } from "mongoose";

export interface IAttribute extends Document {
  _id: mongoose.Types.ObjectId;
  attribute_name: string;
  created_at: Date;
  updated_at: Date;
}
export interface Attribute {
  _id: string;
  attribute_name: string;
  created_at: string;
  updated_at: string;
  // name?: string; // For form use only
  createdAt?: string; // For form use only
  updatedAt?: string; // For form use only
  itemCount?: number;
  variantUsageCount?: number;
}

export interface AttributeItem {
  _id: string;
  item_name: string;
  attribute_id: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttributesResponse {
  success: boolean;
  data: {
    attributes: Attribute[];
  };
  timestamp: string;
}

export interface AttributeItemsResponse {
  success: boolean;
  data: {
    attributes: AttributeItem[];
  };
  timestamp: string;
}

export interface CreateAttributeData {
  attribute_name: string;
}

export interface UpdateAttributeData {
  attribute_name?: string;
}

export interface CreateAttributeItemData {
  item_name: string;
  attribute_id: string;
}

export interface UpdateAttributeItemData {
  item_name?: string;
}
