import type { NextRequest } from "next/server";
import { handleApiError } from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { EchoReachProductVoiceModel } from "@/features/admin/ivr/schema/echoReachProductVoice.schema";

/**
 * DELETE /api/admin/ivr/echoreach/product-voice/[id]
 * Remove a product variant voice mapping
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");

    await connectToDatabase();

    const { id } = await params;
    const deleted = await EchoReachProductVoiceModel.findByIdAndDelete(id);

    if (!deleted) {
      return Response.json(
        { success: false, error: { message: "Mapping not found" } },
        { status: 404 }
      );
    }

    return Response.json({ success: true, message: "Voice mapping removed." });
  } catch (error) {
    return handleApiError(error);
  }
}
