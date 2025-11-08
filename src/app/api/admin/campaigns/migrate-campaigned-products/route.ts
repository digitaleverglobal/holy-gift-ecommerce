import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { sendResponse } from "@/utils/sendResponse";
import { migrateCampaignedProductStatus } from "@/features/admin/campaigns/lib/migrations/migrateCampaignedProducts";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized", null), {
        status: 401,
      });
    }

    // Run the migration
    await migrateCampaignedProductStatus();

    return NextResponse.json(
      sendResponse(true, "Migration completed successfully", null),
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Migration API error:", error);
    return NextResponse.json(
      sendResponse(false, error.message || "Migration failed", null),
      { status: 500 }
    );
  }
}
