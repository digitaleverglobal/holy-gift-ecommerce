import { z } from "zod";

// Validation schema for return purchase items
const returnPurchaseItemSchema = z.object({
    variantId: z.string().min(1, "Variant ID is required"),
    productId: z.string().min(1, "Product ID is required"),
    regular_price: z.number().min(0, "Regular price must be at least 0"),
    return_unit: z.number().min(1, "Return unit must be at least 1"),
    subtotal: z.number().min(0, "Subtotal must be at least 0"),
});

// Main validation schema for return purchase
export const createReturnPurchaseSchema = z.object({
    type: z.enum(["return-to-supplier", "damage", "exchange"]),
    supplier_id: z.string().optional(),
    date: z.string().optional(),
    invoice_no: z.string().max(50, "Invoice number cannot exceed 50 characters").optional(),
    return_total: z.number().min(0, "Return total must be at least 0"),
    suppliers_returnable_amount: z.number().min(0, "Suppliers returnable amount must be at least 0").optional(),
    supplier_due_now: z.number().optional(),
    supplier_total_due: z.number().optional(),
    supplier_returned_amount: z.number().min(0, "Supplier returned amount must be at least 0").optional(),
    note: z.string().max(1000, "Note cannot exceed 1000 characters").optional(),
    status: z.enum(["pending", "completed"]).default("pending"),
    items: z.array(returnPurchaseItemSchema).min(1, "At least one item is required"),
}).refine(
    (data) => {
        // For damage type, return total must be 0
        if (data.type === "damage" && data.return_total !== 0) {
            return false;
        }
        return true;
    },
    {
        message: "Return total must be 0 for damage type",
        path: ["return_total"],
    }
).refine(
    (data) => {
        // Supplier is required for return-to-supplier and exchange types
        if ((data.type === "return-to-supplier" || data.type === "exchange") && !data.supplier_id) {
            return false;
        }
        return true;
    },
    {
        message: "Supplier is required for return-to-supplier and exchange types",
        path: ["supplier_id"],
    }
).refine(
    (data) => {
        // For return-to-supplier type, supplier_returned_amount is required
        if (data.type === "return-to-supplier" && (data.supplier_returned_amount === undefined || data.supplier_returned_amount < 0)) {
            return false;
        }
        return true;
    },
    {
        message: "Supplier returned amount is required for return-to-supplier type",
        path: ["supplier_returned_amount"],
    }
);