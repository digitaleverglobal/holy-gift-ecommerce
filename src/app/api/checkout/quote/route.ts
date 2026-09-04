import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { calculateFreeDeliveryQuote } from "@/lib/delivery/freeDelivery";

const quoteSchema = z.object({
  items: z
    .array(
      z
        .object({
          product_id: z.string().optional(),
          product_variant_id: z.string().optional(),
          quantity: z.number().int().positive().max(1000),
        })
        .refine(
          (item) => item.product_id || item.product_variant_id,
          "Product is required",
        ),
    )
    .min(1),
  delivery_location: z.enum(["inside_dhaka", "outside_dhaka"]),
  discounted_subtotal: z.number().min(0).optional(),
});

export async function POST(request: Request) {
  try {
    const input = quoteSchema.parse(await request.json());
    await connectToDatabase();
    const quote = await calculateFreeDeliveryQuote(
      input.items,
      input.delivery_location,
      input.discounted_subtotal,
    );
    return NextResponse.json({ success: true, data: quote });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to calculate checkout quote";
    return NextResponse.json(
      { success: false, error: { message } },
      { status: 400 },
    );
  }
}
