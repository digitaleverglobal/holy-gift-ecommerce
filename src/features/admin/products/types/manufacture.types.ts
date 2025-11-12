import mongoose from "mongoose";

export interface IManufacture extends Document {
    _id: mongoose.Types.ObjectId;
    inputProducts: mongoose.Types.ObjectId; // Reference to raw material product
    outputProduct: mongoose.Types.ObjectId; // Reference to final product
    inputUnit: number; // Quantity of raw material used
    totalOutput: number; // Quantity of final product produced
    averageOutputPerUnit: number; // Calculated field: totalOutput / inputUnit
    note?: string;
    status: "completed" | "pending" | "cancelled";
    created_at: Date;
    updated_at: Date;
}