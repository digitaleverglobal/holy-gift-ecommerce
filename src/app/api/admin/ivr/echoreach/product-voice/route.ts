import type { NextRequest } from "next/server";
import { handleApiError } from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { EchoReachProductVoiceModel } from "@/features/admin/ivr/schema/echoReachProductVoice.schema";
import mongoose from "mongoose";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

/**
 * GET /api/admin/ivr/echoreach/product-voice
 * List all product variant voice mappings
 */
export async function GET(_request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return Response.json({ success: true, data: [] });
    }

    await connectToDatabase();

    const mappings = await EchoReachProductVoiceModel.find()
      .sort({ createdAt: -1 });

    return Response.json({ success: true, data: mappings });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/admin/ivr/echoreach/product-voice
 * Create a product variant → voice mapping
 * Body: { product_id, variant_id?, product_name, variant_label, voice_id, voice_title, voice_file_url }
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return Response.json({
        success: true,
        message: "Safe mode is active - changes are disabled",
      });
    }

    await connectToDatabase();

    const body = await request.json();
    const { product_id, variant_id, product_name, variant_label, voice_id, voice_title, voice_file_url } = body;

    if (!product_id || !product_name || !voice_id || !voice_title) {
      return Response.json(
        { success: false, error: { message: "product_id, product_name, voice_id, and voice_title are required" } },
        { status: 400 }
      );
    }

    // Upsert: if a mapping for this product+variant already exists, update it
    const filter: Record<string, unknown> = {
      product_id: new mongoose.Types.ObjectId(product_id),
      variant_id: variant_id ? new mongoose.Types.ObjectId(variant_id) : null,
    };

    const update = {
      $set: {
        product_name,
        variant_label: variant_label || "Base",
        voice_id: Number(voice_id),
        voice_title,
        voice_file_url: voice_file_url || "",
        createdBy: new mongoose.Types.ObjectId(session.user._id),
      },
    };

    const mapping = await EchoReachProductVoiceModel.findOneAndUpdate(filter, update, {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
    });

    return Response.json({
      success: true,
      data: mapping,
      message: "Product voice mapping saved.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
