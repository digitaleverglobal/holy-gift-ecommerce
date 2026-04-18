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
