import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { OrderNoteModel } from "@/features/admin/orders/schema/noteSchema";
import mongoose from "mongoose";
import { connectToDatabase } from "@/database/db";
import { env } from "@/config";
import {
  bangladeshCities,
  thanasByCity,
} from "@/features/client/product/lib/bangladesh-locations";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

// Helper function to normalize phone number
function normalizePhoneNumber(phone: string): string {
  // Remove all non-digit characters
  const cleaned = phone.replace(/\D/g, "");

  // If 10 digits, add +880
  if (cleaned.length === 10) {
    return `+880${cleaned}`;
  }

  // If 11 digits, add +88
  if (cleaned.length === 11) {
    return `+88${cleaned}`;
  }

  // If 13 digits starting with 880, add +
  if (cleaned.length === 13 && cleaned.startsWith("880")) {
    return `+${cleaned}`;
  }

  // If already has + and correct length
  if (phone.startsWith("+") && cleaned.length === 13) {
    return phone;
  }

  return `+88${cleaned}`;
}

// Helper function to normalize status
function normalizeStatus(status: string): string {
  return status.toLowerCase().trim().replace(/\s+/g, "_");
}

// Helper function to parse date
function parseDate(dateStr: string): Date {
  // Try different date formats
  const formats = [
    // DD/MM/YYYY or D/M/YYYY
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,
    // MM/DD/YYYY or M/D/YYYY
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,
    // YYYY-MM-DD
    /^(\d{4})-(\d{1,2})-(\d{1,2})$/,
  ];

  // First try: DD/MM/YYYY (common in many countries)
  const match1 = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (match1) {
    const day = parseInt(match1[1]);
    const month = parseInt(match1[2]) - 1; // Month is 0-indexed
    const year = parseInt(match1[3]);

    // Check if it's a valid date
    const date = new Date(year, month, day);
    if (
      date.getFullYear() === year &&
      date.getMonth() === month &&
      date.getDate() === day
    ) {
      return date;
    }
  }

  // Fallback: try to parse with Date constructor
  const fallbackDate = new Date(dateStr);
  if (!isNaN(fallbackDate.getTime())) {
    return fallbackDate;
  }

  // If all fails, return current date
  return new Date();
}

// Validate order status
const VALID_STATUSES = [
  "pending",
  "not_responding",
  "processing",
  "delivered",
  "completed",
  "cancelled",
  "returned",
  "partially_returned",
  "confirmed",
  "hold",
  "pending_return",
  "damaged",
  "hand_delivery",
  "hand_delivery_completed",
  "other",
  "in_complete",
];

interface ImportOrderRow {
  invoice_id: string;
  date: string;
  customer_mobile: string;
  customer_name: string;
  customer_address: string;
  sku: string;
  products: string;
  quantities: string;
  prices: string;
  shipping_charge: string;
  discount?: string;
  due_amount?: string;
  status: string;
  source?: string;
  payment_method?: string;
  packing_note?: string;
  delivery_note?: string;
  staff_note?: string;
  district?: string;
  thana?: string;
}

interface ValidationError {
  row: number;
  field: string;
  message: string;
}

interface ImportResult {
  success: boolean;
  imported: number;
  failed: number;
  errors: Array<{
    row: number;
    errors: ValidationError[];
    data: ImportOrderRow;
  }>;
}

export async function POST(request: NextRequest) {
  const denied = await permissionGate([PERMISSIONS.SETTINGS.IMPORT, PERMISSIONS.SETTINGS.GENERAL]);
  if (denied) return denied;

  const session = await connectToDatabase();

  try {
    // Check authentication
    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    if (!token || !token.sub) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json(
        { success: true, data: [], imported: 0, failed: 0, errors: [] },
        { status: 200 }
      );
    }

    const body = await request.json();
    const { orders } = body;

    if (!orders || !Array.isArray(orders) || orders.length === 0) {
      return NextResponse.json(
        { error: "No orders provided" },
        { status: 400 }
      );
    }

    const result: ImportResult = {
      success: true,
      imported: 0,
      failed: 0,
      errors: [],
    };

    // Process each order
    for (let i = 0; i < orders.length; i++) {
      const orderData = orders[i];
      const rowNumber = i + 2; // +2 because row 1 is header and array is 0-indexed
      const rowErrors: ValidationError[] = [];

      try {
        // Validate required fields
        if (!orderData.invoice_id?.trim()) {
          rowErrors.push({
            row: rowNumber,
            field: "invoice_id",
            message: "Invoice ID is required",
          });
        } else {
          // Check if invoice ID already exists
          const existingOrder = await OrderModel.findOne({
            invoice_id: orderData.invoice_id.trim(),
          });
          if (existingOrder) {
            rowErrors.push({
              row: rowNumber,
              field: "invoice_id",
              message: `Invoice ID ${orderData.invoice_id} already exists in the system`,
            });
          }
        }
        if (!orderData.date?.trim()) {
          rowErrors.push({
            row: rowNumber,
            field: "date",
            message: "Date is required",
          });
        }
        if (!orderData.customer_mobile?.trim()) {
          rowErrors.push({
            row: rowNumber,
            field: "customer_mobile",
            message: "Customer mobile is required",
          });
        }
        if (!orderData.customer_name?.trim()) {
          rowErrors.push({
            row: rowNumber,
            field: "customer_name",
            message: "Customer name is required",
          });
        }
        if (!orderData.customer_address?.trim()) {
          rowErrors.push({
            row: rowNumber,
            field: "customer_address",
            message: "Customer address is required",
          });
        }
        if (!orderData.sku?.trim()) {
          rowErrors.push({
            row: rowNumber,
            field: "sku",
            message: "SKU is required",
          });
        }
        if (!orderData.quantities?.trim()) {
          rowErrors.push({
            row: rowNumber,
            field: "quantities",
            message: "Quantities is required",
          });
        }
        if (!orderData.prices?.trim()) {
          rowErrors.push({
            row: rowNumber,
            field: "prices",
            message: "Prices is required",
          });
        }
        if (!orderData.status?.trim()) {
          rowErrors.push({
            row: rowNumber,
            field: "status",
            message: "Status is required",
          });
        }

        // Validate district and thana if provided
        if (orderData.district?.trim()) {
          const district = orderData.district.trim();
          const validDistrict = bangladeshCities.find(
            (city) => city.toLowerCase() === district.toLowerCase()
          );
          if (!validDistrict) {
            rowErrors.push({
              row: rowNumber,
              field: "district",
              message: `Invalid district: ${district}. Please use a valid district from Bangladesh.`,
            });
          } else if (orderData.thana?.trim()) {
            // Validate thana if district is valid
            const thana = orderData.thana.trim();
            const validThanas = thanasByCity[validDistrict] || [];
            const isValidThana = validThanas.some(
              (t) => t.toLowerCase() === thana.toLowerCase()
            );
            if (!isValidThana) {
              rowErrors.push({
                row: rowNumber,
                field: "thana",
                message: `Invalid thana: ${thana} for district ${validDistrict}.`,
              });
            }
          }
        }

        if (rowErrors.length > 0) {
          result.failed++;
          result.errors.push({
            row: rowNumber,
            errors: rowErrors,
            data: orderData,
          });
          continue;
        }

        // Normalize phone number
        const normalizedPhone = normalizePhoneNumber(orderData.customer_mobile);

        // Parse date
        const orderDate = parseDate(orderData.date);

        // Split SKUs, quantities, and prices
        const skus = orderData.sku.split("|").map((s: string) => s.trim());
        const quantities = orderData.quantities
          .split("|")
          .map((q: string) => parseInt(q.trim()));
        const prices = orderData.prices
          .split("|")
          .map((p: string) => parseFloat(p.trim()));

        // Validate array lengths match
        if (
          skus.length !== quantities.length ||
          skus.length !== prices.length
        ) {
          rowErrors.push({
            row: rowNumber,
            field: "sku/quantities/prices",
            message: "SKU count must match quantities and prices count",
          });
          result.failed++;
          result.errors.push({
            row: rowNumber,
            errors: rowErrors,
            data: orderData,
          });
          continue;
        }

        // Validate and find product variants
        const productVariants = [];
        for (let j = 0; j < skus.length; j++) {
          const variant = await ProductVariantModel.findOne({ SKU: skus[j] });
          if (!variant) {
            rowErrors.push({
              row: rowNumber,
              field: "sku",
              message: `Product variant with SKU ${skus[j]} not found`,
            });
          } else {
            productVariants.push({
              variant,
              quantity: quantities[j],
              price: prices[j],
            });
          }
        }

        if (rowErrors.length > 0) {
          result.failed++;
          result.errors.push({
            row: rowNumber,
            errors: rowErrors,
            data: orderData,
          });
          continue;
        }

        // Normalize and validate status
        const normalizedStatus = normalizeStatus(orderData.status);
        if (!VALID_STATUSES.includes(normalizedStatus)) {
          rowErrors.push({
            row: rowNumber,
            field: "status",
            message: `Invalid status: ${
              orderData.status
            }. Must be one of: ${VALID_STATUSES.join(", ")}`,
          });
          result.failed++;
          result.errors.push({
            row: rowNumber,
            errors: rowErrors,
            data: orderData,
          });
          continue;
        }

        // Find or create customer
        let customer = await CustomerModel.findOne({ phone: normalizedPhone });
        if (!customer) {
          customer = await CustomerModel.create({
            phone: normalizedPhone,
            name: orderData.customer_name,
            address: orderData.customer_address,
            district: orderData.district || "",
            status: "active",
            joined: orderDate,
          });
        } else {
          // Update customer info if name or address changed
          let needsUpdate = false;
          if (orderData.customer_name && !customer.name) {
            customer.name = orderData.customer_name;
            needsUpdate = true;
          }
          if (orderData.customer_address && !customer.address) {
            customer.address = orderData.customer_address;
            needsUpdate = true;
          }
          if (orderData.district && !customer.district) {
            customer.district = orderData.district;
            needsUpdate = true;
          }
          if (needsUpdate) {
            await customer.save();
          }
        }

        // Find or create order source
        let orderSourceId = null;
        if (orderData.source?.trim()) {
          const sourceName = orderData.source.trim();
          let orderSource = await OrderSourceModel.findOne({
            name: { $regex: new RegExp(`^${sourceName}$`, "i") },
          });

          if (!orderSource) {
            orderSource = await OrderSourceModel.create({
              name: sourceName,
              is_active: true,
              is_default: false,
            });
          }
          orderSourceId = orderSource._id;
        }

        // Validate payment method
        let paymentMethod = "cod"; // default
        if (orderData.payment_method?.trim()) {
          const method = orderData.payment_method.toLowerCase().trim();
          if (["cod", "bkash", "sslcommerz"].includes(method)) {
            // Check if gateway exists and is active
            const gateway = await PaymentGatewayModel.findOne({
              type: method,
              status: "active",
            });
            if (gateway) {
              paymentMethod = method;
            }
          }
        }

        // Calculate totals
        let subtotal = 0;
        const orderItems = [];

        for (const item of productVariants) {
          const itemSubtotal = item.price * item.quantity;
          subtotal += itemSubtotal;

          orderItems.push({
            product_variant_id: item.variant._id,
            quantity: item.quantity,
            unit_price: item.price,
            subtotal: itemSubtotal,
            discount_type: "none",
            discount_amount: 0,
            grand_total: itemSubtotal,
          });
        }

        const shippingCharge = parseFloat(orderData.shipping_charge || "0");
        const discount = parseFloat(orderData.discount || "0");
        const grandTotal = subtotal + shippingCharge - discount;

        // Determine delivery location based on district
        let deliveryLocation = "outside_dhaka";
        const normalizedDistrict = orderData.district?.trim() || "";
        if (
          normalizedDistrict.toLowerCase().includes("dhaka") ||
          normalizedDistrict === "Dhaka City" ||
          normalizedDistrict === "Dhaka Sub-Urban"
        ) {
          deliveryLocation = "inside_dhaka";
        }

        // Calculate payment amounts based on due_amount from Excel
        // If due_amount is not provided or is 0, mark as fully paid
        // Otherwise, set due_amount and calculate paid_amount
        const dueAmountFromExcel = parseFloat(orderData.due_amount || "0");
        const dueAmount = dueAmountFromExcel > 0 ? dueAmountFromExcel : 0;
        const paidAmount = dueAmount > 0 ? grandTotal - dueAmount : grandTotal;
        const paymentStatus =
          dueAmount > 0 ? (paidAmount > 0 ? "partial" : "unpaid") : "paid";

        // Create order within a transaction
        const mongoSession = await mongoose.startSession();
        mongoSession.startTransaction();

        try {
          // Create order
          const order = await OrderModel.create(
            [
              {
                invoice_id: orderData.invoice_id,
                customer: customer._id,
                shipping_address: orderData.customer_address,
                address: orderData.customer_address,
                district: normalizedDistrict,
                thana: orderData.thana || "",
                order_status: normalizedStatus,
                order_type: "dashboard" as
                  | "online"
                  | "pos"
                  | "pre_order"
                  | "dashboard",
                payment_method: null,
                payment_status: paymentStatus as "paid" | "unpaid" | "partial",
                subtotal,
                shipping_charge: shippingCharge,
                discount_type: "none" as "percentage" | "amount" | "none",
                discount_amount: discount,
                grand_total: grandTotal,
                paid_amount: paidAmount,
                due_amount: dueAmount,
                delivery_location: deliveryLocation as
                  | "inside_dhaka"
                  | "outside_dhaka",
                order_source: orderSourceId,
                createdAt: orderDate,
                updatedAt: orderDate,
              },
            ],
            { session: mongoSession }
          );

          // Create order items
          for (const item of orderItems) {
            await OrderItemModel.create(
              [
                {
                  order_id: order[0]._id,
                  ...item,
                },
              ],
              { session: mongoSession }
            );
          }

          // Create notes if provided
          const adminId = new mongoose.Types.ObjectId(token.sub);

          if (orderData.packing_note?.trim()) {
            await OrderNoteModel.create(
              [
                {
                  order_id: order[0]._id,
                  note_type: "packaging_note",
                  content: orderData.packing_note.trim(),
                  status: "active",
                  created_by: adminId,
                },
              ],
              { session: mongoSession }
            );
          }

          if (orderData.delivery_note?.trim()) {
            await OrderNoteModel.create(
              [
                {
                  order_id: order[0]._id,
                  note_type: "delivery_note",
                  content: orderData.delivery_note.trim(),
                  status: "active",
                  created_by: adminId,
                },
              ],
              { session: mongoSession }
            );
          }

          if (orderData.staff_note?.trim()) {
            await OrderNoteModel.create(
              [
                {
                  order_id: order[0]._id,
                  note_type: "staff_note",
                  content: orderData.staff_note.trim(),
                  status: "active",
                  created_by: adminId,
                },
              ],
              { session: mongoSession }
            );
          }

          await mongoSession.commitTransaction();
          result.imported++;
        } catch (error: any) {
          await mongoSession.abortTransaction();
          throw error;
        } finally {
          mongoSession.endSession();
        }
      } catch (error: any) {
        console.error(`Error processing row ${rowNumber}:`, error);
        rowErrors.push({
          row: rowNumber,
          field: "general",
          message: error.message || "An unexpected error occurred",
        });
        result.failed++;
        result.errors.push({
          row: rowNumber,
          errors: rowErrors,
          data: orderData,
        });
      }
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error: any) {
    console.error("Order import error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to import orders" },
      { status: 500 }
    );
  }
}
