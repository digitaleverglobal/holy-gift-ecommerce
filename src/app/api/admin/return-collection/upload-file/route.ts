import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { connectToDatabase } from "@/database/db";
import {
  OrderItemModel,
  OrderModel,
  ProductModel,
  ProductVariantModel,
} from "@/database/models";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import OrderNoteModel from "@/features/admin/orders/schema/noteSchema";

export async function POST(req: NextRequest) {
  await connectToDatabase();

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json(
        { success: false, message: "No file uploaded" },
        { status: 400 }
      );
    }

    // Read file buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Read Excel file from buffer
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

    const results = {
      updated: 0,
      foundOrders: [] as any[],
      notFound: [] as string[],
    };

    for (const row of rows as any[]) {
      const invoice = String(row["Invoice"] || "").trim();
      const codAmount = Number(row["COD Amount"]) || 0;
      const status = String(row["Delivery Status"] || "").toLowerCase();

      if (!invoice) continue;

      const order = await OrderModel.findOne({ invoice_id: invoice })
        .populate({
          path: "customer",
          model: CustomerModel,
          select: "_id phone name",
        })
        .lean(); // Add .lean() to get plain JavaScript object

      if (!order) {
        results.notFound.push(invoice);
        continue;
      }

      // Fetch order items separately
      const orderItems = await OrderItemModel.find({ order_id: order._id })
        .populate({
          path: "product_variant_id",
          model: ProductVariantModel,
          populate: {
            path: "product_id",
            model: ProductModel,
            select: "_id title",
          },
        })
        .lean();

      // Fetch staff notes
      const staffNotes = await OrderNoteModel.find({
        order_id: order._id,
        note_type: "staff_note",
      }).lean();

      const formattedOrder = {
        _id: order._id,
        order_data: {
          invoice_id: order.invoice_id,
          order_status: order.order_status,
          order_items: orderItems,
        },
        date_data: {
          created_at: order.createdAt,
          updated_at: order.updatedAt,
          last_updated_by: "admin",
        },
        customer_info: {
          customer_name: (order.customer as any)?.name || "",
          customer_number: (order.customer as any)?.phone || "",
          address: order.shipping_address,
        },
        staff_notes: staffNotes,
        courier: {
          steadfast_invoice: order.steadfast_tracking_code,
          steadfast_status: order.steadfast_status || "",
        },
      };

      results.foundOrders.push(formattedOrder);
      if (
        status.includes("cancelled") ||
        status.includes("returned") ||
        status.includes("partially delivered")
      ) {
        // order.order_status = "returned";
        // order.return_amount = codAmount;
        // order.return_note = `Auto-imported from courier sheet on ${new Date().toISOString()}`;
        // order.return_processed_at = new Date();
        // await order.save();
        results.updated++;
      }
    }
    // console.log("Results:: ", JSON.stringify(results, null, 2));
    return NextResponse.json({
      success: true,
      message: "Return import completed",
      results,
    });
  } catch (error: any) {
    console.error("Import failed:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to import return list",
        error: error.message,
      },
      { status: 500 }
    );
  }
}
