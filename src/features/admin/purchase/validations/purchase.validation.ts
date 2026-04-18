import z from "zod";

export const purchaseSchema = z.object({
  products: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        image: z.string(),
        variation: z.string(),
        sku: z.string(),
        unitCost: z.number().min(0.01, "Unit cost must be greater than $0.01"),
        purchaseUnit: z.number().min(1, "Purchase unit must be at least 1"),
        subtotal: z.number(),
      })
    )
    .min(1, "Please add at least one product to continue"),
  supplierId: z.string().min(1, "Please select a supplier"),
  date: z.string().min(1, "Purchase date is required"),
  invoiceNo: z.string().min(1, "Invoice/Chalan number is required"),

  productTotal: z.number(),
  discount: z.number().min(0, "Discount cannot be negative"),
  supplierPayableAmount: z.number(),
  supplierPaidAmount: z.number().min(0, "Paid amount cannot be negative"),
  supplierDueNow: z.number(),
  supplierTotalDue: z.number(),
  otherCost: z.number().min(0, "Other cost cannot be negative"),
  grandTotal: z.number(),
  note: z.string().optional(),
});
