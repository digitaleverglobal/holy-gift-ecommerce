import { IUserSession } from "@/hook/useHasPermission";
import { Types } from "mongoose";
import { Document } from "mongoose";

export interface IStockAdjustment extends Document {
  note?: string;
  is_deleted: boolean;
  deleted_at?: Date;
  deleted_by?: Types.ObjectId; // FK to User
  created_at: Date;
  updated_at: Date;
  items?: IStockAdjustmentItem[]; // populated virtual
}
export interface IStockAdjustmentItem extends Document {
  stock_id: Types.ObjectId; // FK to StockAdjustment
  product_variant_id: Types.ObjectId; // FK to ProductVariant
  adjustment_type: "increase" | "decrease";
  adjustment_quantity: number;
  created_at: Date;
  updated_at: Date;
}
export interface StockAdjustmentDataTableProps {
  data: IStockAdjustment[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
