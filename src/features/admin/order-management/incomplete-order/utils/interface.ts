import { IAdmin } from "@/features/admin/admins/types/admin.types";
import {
  ICustomer,
  ICustomerDoc,
} from "@/features/admin/customer/types/customerType";
import { IIncompleteOrderNote } from "@/features/admin/orders/schema/IncompleteORderNoteSchema";
import { IProduct } from "@/features/admin/products/schema/product.schema";
import { IProductVariant } from "@/features/admin/products/schema/productVariant.schema";
import mongoose from "mongoose";

export interface IIncompleteOrderDoc extends Document {
  _id: mongoose.Types.ObjectId | string;
  customer?: ICustomerDoc & {
    courier_history?: {
      total_delivered?: number;
      total_cancel?: number;
    };
  };
  product_variant_id: IProductVariant & {
    product_id: IProduct;
  };
  quantity: number;
  unit_price: number;
  assign_to: IAdmin | null;
  phone: string;
  duplicate_ip: boolean;
  duplicate_phone: boolean;
  address?: string;
  user_ip?: string;
  user_agent?: string;
  notes?: IIncompleteOrderNote[];
  order_source?: string;
  status: "pending" | "deleted" | "confirm" | "reject" | "contacted" | "new";
  createdAt: Date;
  updatedAt: Date;
}
