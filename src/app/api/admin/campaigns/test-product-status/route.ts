/**
 * API endpoint to test the campaign product status system
 * Usage: POST /api/admin/campaigns/test-product-status
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { sendResponse } from "@/utils/sendResponse";
import { connectToDatabase } from "@/database/db";
import { testCampaignUtils } from "@/features/admin/campaigns/lib/utils/testCampaignUtils";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized", null), {
        status: 401,
      });
    }

    await connectToDatabase();

    // Run the test utilities
    await testCampaignUtils();

    return NextResponse.json(
      sendResponse(
        true,
        "Campaign product status test completed successfully",
        null
      ),
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Test API error:", error);
    return NextResponse.json(
      sendResponse(false, error.message || "Test failed", null),
      { status: 500 }
    );
  }
}
