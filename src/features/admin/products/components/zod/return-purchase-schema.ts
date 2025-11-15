import { z } from 'zod';

// Helper function for money validation
const moneySchema = z.number().min(0, "Amount cannot be negative").default(0);

// Product variant schema
export const selectedProductVariantSchema = z.object({
    id: z.string(),
    variantId: z.string(),
    productId: z.string(),
    title: z.string(),
    productTitle: z.string(),
    image: z.string(),
    regular_price: moneySchema,
    return_unit: z.number().min(1, "Quantity must be at least 1"),
    subtotal: moneySchema,
    SKU: z.string(),
});

// Base form schema without conditional validation
const baseReturnPurchaseSchema = z.object({
    type: z.enum(["return-to-supplier", "damage", "exchange"], {
        error: "Please select a valid return type"
        // errorMap: () => ({ message: "Please select a valid return type" })
    }),
    supplier_id: z.string().min(1, "Supplier is required"),
    date: z.string().min(1, "Date is required"),
    invoice_no: z.string().optional(),
    return_total: moneySchema,
    suppliers_returnable_amount: moneySchema,
    supplier_due_now: moneySchema,
    supplier_total_due: moneySchema,
    supplier_returned_amount: moneySchema,
    note: z.string().optional(),
    status: z.enum(["pending", "completed"]).default("pending"),
    selectedProductVariants: z.array(selectedProductVariantSchema).min(1, "At least one product variant is required"),
});

// Main form schema with conditional validation
export const returnPurchaseSchema = baseReturnPurchaseSchema
    .refine((data) => {
        // For return-to-supplier, supplier_id is required
        if (data.type === "return-to-supplier") {
            return data.supplier_id.length > 0;
        }
        return true;
    }, {
        message: "Supplier is required for return to supplier",
        path: ["supplier_id"],
    })
    .refine((data) => {
        // For return-to-supplier, supplier_returned_amount must be valid
        if (data.type === "return-to-supplier") {
            return data.supplier_returned_amount >= 0;
        }
        return true;
    }, {
        message: "Supplier returned amount must be non-negative",
        path: ["supplier_returned_amount"],
    })
    .refine((data) => {
        // For exchange, supplier_id is required
        if (data.type === "exchange") {
            return data.supplier_id.length > 0;
        }
        return true;
    }, {
        message: "Supplier is required for exchange",
        path: ["supplier_id"],
    })
    .refine((data) => {
        // For damage returns, all prices should be 0
        if (data.type === "damage") {
            const hasNonZeroPrices = data.selectedProductVariants.some(
                variant => variant.regular_price !== 0 || variant.subtotal !== 0
            );
            return !hasNonZeroPrices;
        }
        return true;
    }, {
        message: "Prices must be zero for damage returns",
        path: ["selectedProductVariants"],
    });

// Type exports
export type ReturnPurchaseFormData = z.infer<typeof returnPurchaseSchema>;
export type SelectedProductVariant = z.infer<typeof selectedProductVariantSchema>;

// Additional utility schemas for API requests/responses
export const returnPurchaseSubmissionSchema = returnPurchaseSchema.omit({
    suppliers_returnable_amount: true,
    supplier_due_now: true,
    supplier_total_due: true,
}).extend({
    // Additional fields that might be needed for API submission
    created_by: z.string().optional(),
    warehouse_id: z.string().optional(),
});

export type ReturnPurchaseSubmissionData = z.infer<typeof returnPurchaseSubmissionSchema>;

// Schema for API response
export const returnPurchaseResponseSchema = z.object({
    success: z.boolean(),
    data: z.object({
        id: z.string(),
        type: z.enum(["return-to-supplier", "damage", "exchange"]),
        supplier_id: z.string(),
        date: z.string(),
        invoice_no: z.string().optional(),
        return_total: z.number(),
        supplier_returned_amount: z.number(),
        note: z.string().optional(),
        status: z.enum(["pending", "completed"]),
        created_by: z.string(),
        created_at: z.string(),
        updated_at: z.string(),
        products: z.array(selectedProductVariantSchema.extend({
            id: z.string(),
            return_purchase_id: z.string(),
        })),
    }),
    message: z.string().optional(),
});

export type ReturnPurchaseResponse = z.infer<typeof returnPurchaseResponseSchema>;

// Schema for updating return purchase
export const updateReturnPurchaseSchema = returnPurchaseSchema.partial().omit({
    selectedProductVariants: true,
}).extend({
    products: z.array(selectedProductVariantSchema.extend({
        id: z.string().optional(), // For existing products
    })).optional(),
});

export type UpdateReturnPurchaseData = z.infer<typeof updateReturnPurchaseSchema>;

// Validation functions
export const validateReturnPurchase = (data: unknown) => {
    return returnPurchaseSchema.safeParse(data);
};

export const validateReturnPurchaseSubmission = (data: unknown) => {
    return returnPurchaseSubmissionSchema.safeParse(data);
};

// Helper function to calculate totals
export const calculateProductVariantTotals = (variants: SelectedProductVariant[], returnType: string) => {
    if (returnType === "damage") {
        return {
            returnTotal: 0,
            totalQuantity: variants.reduce((sum, variant) => sum + variant.return_unit, 0),
        };
    }

    const returnTotal = variants.reduce((sum, variant) => sum + variant.subtotal, 0);
    const totalQuantity = variants.reduce((sum, variant) => sum + variant.return_unit, 0);

    return {
        returnTotal: parseFloat(returnTotal.toFixed(2)),
        totalQuantity,
    };
};

// Helper function to create initial product variant data
export const createProductVariantData = (
    variant: any,
    product: any,
    returnType: string
): SelectedProductVariant => {
    const regularPrice = returnType === "damage" ? 0 : variant.regular_price;
    const subtotal = returnType === "damage" ? 0 : variant.regular_price;

    return {
        id: variant._id.toString(),
        variantId: variant._id.toString(),
        productId: product._id.toString(),
        title: `${product.title} - ${variant.SKU}`,
        productTitle: product.title,
        image: variant.image_url?.[0] || product.images?.[0] || "/placeholder-image.jpg",
        regular_price: regularPrice,
        return_unit: 1,
        subtotal: subtotal,
        SKU: variant.SKU,
    };
};

// Default form values
export const defaultReturnPurchaseValues: ReturnPurchaseFormData = {
    type: "" as any, // This will be set by the user
    supplier_id: "",
    date: new Date().toISOString().split('T')[0],
    invoice_no: "",
    return_total: 0,
    suppliers_returnable_amount: 0,
    supplier_due_now: 0,
    supplier_total_due: 0,
    supplier_returned_amount: 0,
    note: "",
    status: "pending",
    selectedProductVariants: [],
};