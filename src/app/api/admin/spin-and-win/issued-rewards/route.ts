import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { CustomerRewardModel } from "@/features/admin/spin-and-win/schema/customerReward.schema";
import { requireViewSpinRewards } from "@/features/admin/spin-and-win/lib/permissions";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/spin-and-win/issued-rewards
 *
 * The winner / reward list. Supports the filters the admin screen needs:
 * campaign, reward type, status, customer or mobile, order id and a
 * created-date range.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");
    await requireViewSpinRewards();

    await connectToDatabase();

    const sp = request.nextUrl.searchParams;
    const page = Math.max(1, parseInt(sp.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(sp.get("limit") || "20")));

    const filter: Record<string, any> = {};

    const campaignId = sp.get("campaign_id");
    if (campaignId) filter.campaign_id = campaignId;

    const rewardType = sp.get("reward_type");
    if (rewardType) filter["snapshot.reward_type"] = rewardType;

    const status = sp.get("status");
    if (status) filter.status = status;

    const orderInvoiceId = sp.get("order_invoice_id");
    if (orderInvoiceId) {
      filter.order_invoice_id = { $regex: orderInvoiceId, $options: "i" };
    }

    // Free-text across code, phone and customer name.
    const search = sp.get("search");
    if (search) {
      filter.$or = [
        { reward_code: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { customer_name: { $regex: search, $options: "i" } },
      ];
    }

    const startDate = sp.get("start_date");
    const endDate = sp.get("end_date");
    if (startDate || endDate) {
      filter.created_at = {};
      if (startDate) filter.created_at.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.created_at.$lte = end;
      }
    }

    // Summary reflects the active filter minus the status clause, so the
    // per-status totals stay meaningful while a status filter is applied.
    // `status` must be *removed*, not set to undefined — Mongo would read
    // `{status: undefined}` as "status is null".
    const { status: _omitStatus, ...filterWithoutStatus } = filter;

    const [rewards, total, statusCounts] = await Promise.all([
      CustomerRewardModel.find(filter)
        .sort({ created_at: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      CustomerRewardModel.countDocuments(filter),
      CustomerRewardModel.aggregate([
        { $match: filterWithoutStatus },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]).catch(() => []),
    ]);

    const summary = statusCounts.reduce(
      (acc: Record<string, number>, row: any) => {
        acc[row._id] = row.count;
        return acc;
      },
      {},
    );

    return createSuccessResponse({
      rewards: rewards.map((reward: any) => ({
        ...reward,
        id: reward._id,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      summary,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
