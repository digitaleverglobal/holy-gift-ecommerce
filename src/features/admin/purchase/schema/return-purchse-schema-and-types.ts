import mongoose, { type Document, Schema } from "mongoose";

// Interface for individual return items
export interface IReturnPurchaseItem {
    variant_id: mongoose.Types.ObjectId;
    product_id: mongoose.Types.ObjectId;
    regular_price: number;
    return_unit: number;
    subtotal: number;
}

// Main return purchase interface
export interface IReturnPurchase extends Document {
    _id: mongoose.Types.ObjectId;
    type: "return-to-supplier" | "damage" | "exchange";
    supplier_id?: mongoose.Types.ObjectId;
    date: Date;
    invoice_no?: string;
    return_total: number;
    suppliers_returnable_amount?: number;
    supplier_due_now?: number;
    supplier_total_due?: number;
    supplier_returned_amount?: number;
    note?: string;
    status: "pending" | "completed";
    items: IReturnPurchaseItem[];
    created_by?: mongoose.Types.ObjectId;
    created_at: Date;
    updated_at: Date;
}

// Schema for return purchase items
const returnPurchaseItemSchema = new Schema<IReturnPurchaseItem>(
    {
        variant_id: {
            type: Schema.Types.ObjectId,
            ref: "ProductVariant",
            required: [true, "Variant ID is required"],
        },
        product_id: {
            type: Schema.Types.ObjectId,
            ref: "Product",
            required: [true, "Product ID is required"],
        },
        regular_price: {
            type: Number,
            required: [true, "Regular price is required"],
            min: [0, "Regular price must be at least 0"],
            default: 0,
        },
        return_unit: {
            type: Number,
            required: [true, "Return unit is required"],
            min: [1, "Return unit must be at least 1"],
        },
        subtotal: {
            type: Number,
            required: [true, "Subtotal is required"],
            min: [0, "Subtotal must be at least 0"],
            default: 0,
        },
    },
    { _id: false }
);

// Main return purchase schema
const returnPurchaseSchema = new Schema<IReturnPurchase>(
    {
        type: {
            type: String,
            enum: {
                values: ["return-to-supplier", "damage", "exchange"],
                message: "Type must be return-to-supplier, damage, or exchange",
            },
            required: [true, "Return type is required"],
        },
        supplier_id: {
            type: Schema.Types.ObjectId,
            ref: "Supplier",
            required: function (this: IReturnPurchase) {
                return this.type === "return-to-supplier" || this.type === "exchange";
            },
            validate: {
                validator: function (this: IReturnPurchase, value: mongoose.Types.ObjectId) {
                    if (this.type === "return-to-supplier" || this.type === "exchange") {
                        return !!value;
                    }
                    return true;
                },
                message: "Supplier is required for return-to-supplier and exchange types",
            },
        },
        date: {
            type: Date,
            required: [true, "Date is required"],
            default: Date.now,
        },
        invoice_no: {
            type: String,
            trim: true,
            maxlength: [50, "Invoice number cannot exceed 50 characters"],
        },
        return_total: {
            type: Number,
            required: [true, "Return total is required"],
            min: [0, "Return total must be at least 0"],
            default: 0,
            validate: {
                validator: function (this: IReturnPurchase, value: number) {
                    // For damage type, return total must be 0
                    if (this.type === "damage") {
                        return value === 0;
                    }
                    return value >= 0;
                },
                message: "Return total must be 0 for damage type",
            },
        },
        suppliers_returnable_amount: {
            type: Number,
            min: [0, "Suppliers returnable amount must be at least 0"],
            default: 0,
            required: function (this: IReturnPurchase) {
                return this.type === "return-to-supplier";
            },
        },
        supplier_due_now: {
            type: Number,
            default: 0,
            required: function (this: IReturnPurchase) {
                return this.type === "return-to-supplier";
            },
        },
        supplier_total_due: {
            type: Number,
            default: 0,
            required: function (this: IReturnPurchase) {
                return this.type === "return-to-supplier";
            },
        },
        supplier_returned_amount: {
            type: Number,
            min: [0, "Supplier returned amount must be at least 0"],
            default: 0,
            required: function (this: IReturnPurchase) {
                return this.type === "return-to-supplier";
            },
        },
        note: {
            type: String,
            trim: true,
            maxlength: [1000, "Note cannot exceed 1000 characters"],
        },
        status: {
            type: String,
            enum: {
                values: ["pending", "completed"],
                message: "Status must be pending or completed",
            },
            default: "pending",
        },
        items: {
            type: [returnPurchaseItemSchema],
            required: [true, "At least one item is required"],
            validate: {
                validator: function (items: IReturnPurchaseItem[]) {
                    return items.length > 0;
                },
                message: "At least one return item is required",
            },
        },
        created_by: {
            type: Schema.Types.ObjectId,
            ref: "Admins",
        },
    },
    {
        timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
        toJSON: { virtuals: true },
    }
);


// Pre-save middleware to handle business logic
returnPurchaseSchema.pre("save", async function (next) {
    try {
        const returnDoc = this;

        // Validate items based on type
        if (returnDoc.type === "damage") {
            // For damage type, ensure all prices and subtotals are 0
            returnDoc.items.forEach((item) => {
                item.regular_price = 0;
                item.subtotal = 0;
            });
            returnDoc.return_total = 0;
        }

        // Update product variant stock for all types
        const ProductVariantModel = mongoose.model("ProductVariant");
        for (const item of returnDoc.items) {
            await ProductVariantModel.findByIdAndUpdate(
                item.variant_id,
                { $inc: { stock: -item.return_unit } },
                { new: true }
            );
        }

        // Handle supplier updates for return-to-supplier type
        if (returnDoc.type === "return-to-supplier" && returnDoc.supplier_id) {
            const SupplierModel = mongoose.model("Supplier");
            const supplier = await SupplierModel.findById(returnDoc.supplier_id);

            if (supplier) {
                // Update supplier's previous_due
                // New due = Old due - supplier_returned_amount
                const newDue = supplier.previous_due - (returnDoc.supplier_returned_amount || 0);

                await SupplierModel.findByIdAndUpdate(
                    returnDoc.supplier_id,
                    { previous_due: newDue },
                    { new: true }
                );
            }
        }

        next();
    } catch (error) {
        next(error as Error);
    }
});

// Post-save middleware for exchange status updates
returnPurchaseSchema.post("findOneAndUpdate", async function (doc) {
    if (doc && doc.type === "exchange" && doc.status === "completed") {
        // Additional logic when exchange is completed
        console.log(`Exchange return ${doc._id} has been completed`);
    }
});

// Static methods
returnPurchaseSchema.statics.findByType = function (type: string) {
    return this.find({ type })
        .populate("supplier_id")
        .populate("items.variant_id")
        .populate("items.product_id")
        .populate("created_by");
};

returnPurchaseSchema.statics.findBySupplier = function (
    supplierId: mongoose.Types.ObjectId
) {
    return this.find({ supplier_id: supplierId })
        .populate("supplier_id")
        .populate("items.variant_id")
        .populate("items.product_id")
        .populate("created_by");
};

returnPurchaseSchema.statics.findPendingExchanges = function () {
    return this.find({ type: "exchange", status: "pending" })
        .populate("supplier_id")
        .populate("items.variant_id")
        .populate("items.product_id")
        .populate("created_by");
};

returnPurchaseSchema.statics.getTotalReturnsByType = function (type: string) {
    return this.aggregate([
        { $match: { type } },
        { $group: { _id: null, total: { $sum: "$return_total" } } },
    ]);
};

returnPurchaseSchema.statics.getReturnStatistics = function () {
    return this.aggregate([
        {
            $group: {
                _id: "$type",
                count: { $sum: 1 },
                totalAmount: { $sum: "$return_total" },
            },
        },
    ]);
};

// New static method for finding with full population
returnPurchaseSchema.statics.findWithPopulate = function (query = {}) {
    return this.find(query)
        .populate({
            path: "supplier_id",
            select: "name email phone address previous_due",
        })
        .populate({
            path: "items.variant_id",
            select: "SKU regular_price special_price stock image_url barcode unit_price product_unit",
        })
        .populate({
            path: "items.product_id",
            select: "title images slug status type category_id brand",
            populate: [
                { path: "category_id", select: "name" },
                { path: "brand", select: "name" },
            ],
        })
        .populate({
            path: "created_by",
            select: "name email",
        })
        .sort({ created_at: -1 });
};

// New static method for finding by ID with full population
returnPurchaseSchema.statics.findByIdWithPopulate = function (id: mongoose.Types.ObjectId) {
    return this.findById(id)
        .populate({
            path: "supplier_id",
            select: "name email phone address previous_due",
        })
        .populate({
            path: "items.variant_id",
            select: "SKU regular_price special_price stock image_url barcode unit_price product_unit",
        })
        .populate({
            path: "items.product_id",
            select: "title images slug status type category_id brand",
            populate: [
                { path: "category_id", select: "name" },
                { path: "brand", select: "name" },
            ],
        })
        .populate({
            path: "created_by",
            select: "name email",
        });
};

// Instance methods
returnPurchaseSchema.methods.markAsCompleted = async function () {
    this.status = "completed";
    return await this.save();
};

returnPurchaseSchema.methods.getTotalItems = function () {
    return this.items.reduce((sum: number, item: { return_unit: number }) => sum + item.return_unit, 0);
};

// Instance method to populate relationships
returnPurchaseSchema.methods.populateAll = async function () {
    await this.populate([
        {
            path: "supplier_id",
            select: "name email phone address previous_due",
        },
        {
            path: "items.variant_id",
            select: "SKU regular_price special_price stock image_url barcode unit_price product_unit",
        },
        {
            path: "items.product_id",
            select: "title images slug status type category_id brand",
            populate: [
                { path: "category_id", select: "name" },
                { path: "brand", select: "name" },
            ],
        },
        {
            path: "created_by",
            select: "name email",
        },
    ]);
    return this;
};

// Prevent duplicate model compilation
export const ReturnPurchaseModel =
    mongoose.models.ReturnPurchase ||
    mongoose.model<IReturnPurchase>("ReturnPurchase", returnPurchaseSchema);