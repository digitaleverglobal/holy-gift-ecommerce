import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { SpinModel } from "@/features/admin/spin-and-win/schema/spin.schema";
import { CustomerRewardModel } from "@/features/admin/spin-and-win/schema/customerReward.schema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { requireViewSpinAndWin } from "@/features/admin/spin-and-win/lib/permissions";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/spin-and-win/stats
 *
 * Summary counters for the Spin & Win overview cards. Scoped to a single
 * campaign when `campaign_id` is supplied, otherwise all-time totals.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");
    await requireViewSpinAndWin();

    await connectToDatabase();

    const campaignId = request.nextUrl.searchParams.get("campaign_id");
    const spinFilter: Record<string, unknown> = {};
    const rewardFilter: Record<string, unknown> = {};
    const orderFilter: Record<string, unknown> = { has_spin_reward: true };

    if (campaignId) {
      spinFilter.campaign_id = campaignId;
      rewardFilter.campaign_id = campaignId;
      orderFilter["spin_reward.campaign_id"] = campaignId;
    }

    const [
      totalSpins,
      winningSpins,
      rewardsIssued,
      rewardsUsed,
      rewardsExpired,
      rewardsCancelled,
      spinOrders,
      discountTotals,
      freeProductsClaimed,
    ] = await Promise.all([
      SpinModel.countDocuments(spinFilter),
      SpinModel.countDocuments({ ...spinFilter, is_winning: true }),
      CustomerRewardModel.countDocuments(rewardFilter),
      CustomerRewardModel.countDocuments({ ...rewardFilter, status: "used" }),
      CustomerRewardModel.countDocuments({ ...rewardFilter, status: "expired" }),
      CustomerRewardModel.countDocuments({
        ...rewardFilter,
        status: "cancelled",
      }),
      OrderModel.countDocuments(orderFilter),
      OrderModel.aggregate([
        { $match: orderFilter },
        {
          $group: {
            _id: null,
            total_discount: { $sum: "$spin_reward.discount_amount" },
            total_revenue: { $sum: "$grand_total" },
          },
        },
      ]),
      OrderModel.countDocuments({
        ...orderFilter,
        "spin_reward.reward_type": "free_product",
      }),
    ]);

    const totalDiscount = discountTotals[0]?.total_discount || 0;
    const totalRevenue = discountTotals[0]?.total_revenue || 0;

    const percent = (numerator: number, denominator: number) =>
      denominator > 0 ? Math.round((numerator / denominator) * 100) : 0;

    return createSuccessResponse({
      stats: {
        total_spins: totalSpins,
        total_winners: winningSpins,
        rewards_issued: rewardsIssued,
        rewards_used: rewardsUsed,
        rewards_expired: rewardsExpired,
        rewards_cancelled: rewardsCancelled,
        rewards_available: Math.max(
          0,
          rewardsIssued - rewardsUsed - rewardsExpired - rewardsCancelled,
        ),
        spin_orders: spinOrders,
        total_discount_given: totalDiscount,
        total_spin_revenue: totalRevenue,
        free_products_claimed: freeProductsClaimed,
        // Share of spins that produced a reward.
        win_rate: percent(winningSpins, totalSpins),
        // Share of issued rewards that were actually redeemed.
        reward_usage_rate: percent(rewardsUsed, rewardsIssued),
        // Share of spins that ended in an order.
        conversion_rate: percent(spinOrders, totalSpins),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
