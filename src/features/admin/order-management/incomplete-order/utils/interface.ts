import { IAdmin } from "@/features/admin/admins/types/admin.types";
import { ICustomerDoc } from "@/features/admin/customer/types/customerType";
import { IProduct } from "@/features/admin/products/schema/product.schema";
import mongoose from "mongoose";

export interface IIncompleteOrderDoc extends Document {
  _id: mongoose.Types.ObjectId | string;
  customer?: ICustomerDoc;
  product_id: IProduct;
  quantity: number;
  unit_price: number;
  assign_to: IAdmin | null;
  phone: string;
  duplicate_ip: boolean;
  duplicate_phone: boolean;
  address?: string;
  user_ip?: string;
  user_agent?: string;
  notes?: string;
  order_source?: string;
  status: "pending" | "deleted" | "confirmed" | "reject" | "contacted" | "new";
  createdAt: Date;
  updatedAt: Date;
}
