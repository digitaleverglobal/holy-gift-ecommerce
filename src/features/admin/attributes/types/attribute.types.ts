import mongoose, { type Document } from "mongoose";

export interface IAttribute extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
}
export interface Attribute {
  _id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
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
  name: string;
}

export interface UpdateAttributeData {
  name?: string;
}

export interface CreateAttributeItemData {
  item_name: string;
  attribute_id: string;
}

export interface UpdateAttributeItemData {
  item_name?: string;
}
