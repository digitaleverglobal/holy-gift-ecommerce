import mongoose, { Schema } from "mongoose";
import { IManufacture } from "../types/manufacture.types";



const manufactureSchema = new Schema<IManufacture>(
    {
        inputProducts: {
            type: Schema.Types.ObjectId,
            ref: "Product",
            required: [true, "Input product (raw material) is required"],
        },
        outputProduct: {
            type: Schema.Types.ObjectId,
            ref: "Product",
            required: [true, "Output product is required"],
        },
        inputUnit: {
            type: Number,
            required: [true, "Input unit is required"],
            min: [0.01, "Input unit must be greater than 0"],
        },
        totalOutput: {
            type: Number,
            required: [true, "Total output is required"],
            min: [0.01, "Total output must be greater than 0"],
        },
        averageOutputPerUnit: {
            type: Number,
            required: true,
        },
        note: {
            type: String,
            trim: true,
            maxlength: [1000, "Note cannot exceed 1000 characters"],
        },
        status: {
            type: String,
            enum: {
                values: ["completed", "pending", "cancelled"],
                message: "Status must be completed, pending, or cancelled",
            },
            default: "pending",
        },
    },
    {
        timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
        toJSON: {
            virtuals: true,
        },
        toObject: {
            virtuals: true,
        },
    }
);

// Pre-save middleware to calculate average output per unit
manufactureSchema.pre("save", function (next) {
    if (this.inputUnit > 0 && this.totalOutput > 0) {
        this.averageOutputPerUnit = this.totalOutput / this.inputUnit;
    }
    next();
});

// Pre-update middleware to recalculate average if input/output changes
manufactureSchema.pre("findOneAndUpdate", function (next) {
    const update = this.getUpdate() as any;

    if (update.$set) {
        const inputUnit = update.$set.inputUnit;
        const totalOutput = update.$set.totalOutput;

        if (inputUnit && totalOutput && inputUnit > 0) {
            update.$set.averageOutputPerUnit = totalOutput / inputUnit;
        }
    }

    next();
});

// Virtual to populate input and output products
manufactureSchema.virtual("inputProductDetails", {
    ref: "Product",
    localField: "inputProducts",
    foreignField: "_id",
    justOne: true,
});

manufactureSchema.virtual("outputProductDetails", {
    ref: "Product",
    localField: "outputProduct",
    foreignField: "_id",
    justOne: true,
});

// Prevent duplicate model compilation
export const ManufactureModel =
    mongoose.models.Manufacture ||
    mongoose.model<IManufacture>("Manufacture", manufactureSchema);