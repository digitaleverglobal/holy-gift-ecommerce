import mongoose from "mongoose";

export interface IInputProduct {
  productVariant: mongoose.Types.ObjectId; // Reference to raw material product variant
  quantity: number; // Quantity of this raw material used
}

export interface IManufacture extends Document {
  _id: mongoose.Types.ObjectId;
  inputProducts: IInputProduct[]; // Array of input product variants with quantities
  outputProductVariant: mongoose.Types.ObjectId; // Reference to final product variant
  totalOutput: number; // Quantity of final product produced
  note?: string;
  status: "completed" | "pending" | "cancelled";
  created_at: Date;
  updated_at: Date;
}
