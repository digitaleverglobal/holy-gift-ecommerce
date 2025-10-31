import mongoose from "mongoose";
import { ICustomerDoc } from "../../customer/types/customerType";
import { IProduct } from "../../products/schema/product.schema";
import { IAdmin } from "../../admins/types/admin.types";
import { IProductVariant } from "../../products/schema/productVariant.schema";
import { IIncompleteOrderNote } from "./IncompleteORderNoteSchema";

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
  city?: string;
  thana?: string;
  area_village?: string;
  user_ip?: string;
  user_agent?: string;
  order_source?: string;
  status: 
    | "new" 
    | "contacted" 
    | "interested" 
    | "not_interested" 
    | "pending" 
    | "lost" 
    | "confirm" 
    | "deleted"| "reject"
  createdAt: Date;
  updatedAt: Date;  
  notes?: IIncompleteOrderNote[];
}
