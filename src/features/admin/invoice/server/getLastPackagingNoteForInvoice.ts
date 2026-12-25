"use server";

import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import OrderNoteModel from "../../orders/schema/noteSchema";

export const getLastPackagingNoteForInvoice = async (invoiceId: string) => {
  try {
    await connectToDatabase();
    const order = await OrderModel.findOne({ invoice_id: invoiceId });
    if (!order) {
      return {
        success: false,
        data: null,
        message: "Order not found",
      };
    }
    const packagingNote = await OrderNoteModel.findOne({
      order_id: order._id,
      note_type: "packaging_note",
    }).sort({ createdAt: -1 });
    return {
      success: true,
      data: packagingNote,
      message: "Packaging note fetched successfully",
    };
  } catch (error) {
    console.error("Error fetching last packaging note:", error);
    return null;
  }
};

export interface InvoiceNotesSummary {
  packagingNote: string;
  courierNote?: string;
}

export const getLastInvoiceNotesByInvoiceIds = async (
  invoiceIds: string[],
): Promise<Record<string, InvoiceNotesSummary>> => {
  const uniqueInvoiceIds = Array.from(
    new Set(invoiceIds.map((id) => (id || "").trim()).filter(Boolean)),
  );
  if (uniqueInvoiceIds.length === 0) {
    return {};
  }

  try {
    await connectToDatabase();
    const orders = await OrderModel.find({
      invoice_id: { $in: uniqueInvoiceIds },
    })
      .select("_id invoice_id")
      .lean();

    if (orders.length === 0) {
      return {};
    }

    const orderIdToInvoiceId = new Map<string, string>();
    for (const order of orders) {
      if (order._id && order.invoice_id) {
        orderIdToInvoiceId.set(order._id.toString(), order.invoice_id);
      }
    }

    const notes = await OrderNoteModel.find({
      order_id: { $in: orders.map((order) => order._id) },
      note_type: { $in: ["packaging_note", "courier_note"] },
      status: "active",
    })
      .sort({ createdAt: -1 })
      .select("order_id note_type content")
      .lean();

    const result: Record<string, InvoiceNotesSummary> = {};
    for (const note of notes) {
      const orderId = note.order_id?.toString?.() || String(note.order_id);
      const invoiceId = orderIdToInvoiceId.get(orderId);
      if (!invoiceId) continue;

      const content = (note.content || "").trim();
      if (!content) continue;

      if (!result[invoiceId]) {
        result[invoiceId] = { packagingNote: "" };
      }

      if (note.note_type === "packaging_note" && !result[invoiceId].packagingNote) {
        result[invoiceId].packagingNote = content;
      } else if (
        note.note_type === "courier_note" &&
        !result[invoiceId].courierNote
      ) {
        result[invoiceId].courierNote = content;
      }
    }

    return result;
  } catch (error) {
    console.error("Error fetching invoice notes:", error);
    return {};
  }
};
