import mongoose from "mongoose";
import { ICustomerDoc } from "../../customer/types/customerType";
import { IProduct } from "../../products/schema/product.schema";
import { IAdmin } from "../../admins/types/admin.types";
import { IProductVariant } from "../../products/schema/productVariant.schema";

export interface IIncompleteOrderDoc extends Document {
  _id: mongoose.Types.ObjectId | string;
  customer?: mongoose.Types.ObjectId | ICustomerDoc;
  product_variant_id:
    | mongoose.Types.ObjectId
    | (IProductVariant & {
        product_id: mongoose.Types.ObjectId | IProduct;
      });
  quantity: number;
  unit_price: number;
  assign_to: mongoose.Types.ObjectId | IAdmin | null;
  phone: string;
  duplicate_ip: boolean;
  duplicate_phone: boolean;
  address?: string;
  user_ip?: string;
  user_agent?: string;
  notes?: string;
  order_source?: string;
  status: "pending" | "deleted" | "confirm" | "reject" | "contacted" | "new";
  createdAt: Date;
  updatedAt: Date;
}
