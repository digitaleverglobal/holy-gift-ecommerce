import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { SpinRewardModel } from "@/features/admin/spin-and-win/schema/spinReward.schema";
import { CustomerRewardModel } from "@/features/admin/spin-and-win/schema/customerReward.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { requireManageSpinAndWin } from "@/features/admin/spin-and-win/lib/permissions";
import { rewardInputSchema } from "@/features/admin/spin-and-win/validation/spinAndWin.validation";

export const dynamic = "force-dynamic";

const updateSchema = rewardInputSchema;

/** PUT — update a reward segment definition. */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");
    await requireManageSpinAndWin();

    const input = updateSchema.parse(await request.json());
    await connectToDatabase();

    const existing = await SpinRewardModel.findById(params.id);
    if (!existing) throw new NotFoundError("Reward segment not found");

    if (input.reward_type === "free_product" && input.product_id) {
      const product = await ProductModel.findById(input.product_id)
        .select("_id status")
        .lean<{ status?: string } | null>();
      if (!product) throw new BadRequestError("Selected product was not found");
      if (product.status !== "active") {
        throw new BadRequestError("Selected product is not active");
      }
    }

    // Stock already handed out can't be un-issued; refuse a total that
    // would make `remaining` negative.
    if (
      input.total_quantity !== null &&
      input.total_quantity !== undefined &&
      input.total_quantity < existing.issued_count
    ) {
      throw new BadRequestError(
        `${existing.issued_count} of this reward have already been issued. Total quantity cannot be lower than that.`,
      );
    }

    const reward = await SpinRewardModel.findByIdAndUpdate(
      params.id,
      {
        $set: {
          ...input,
          product_id:
            input.reward_type === "free_product" ? input.product_id : null,
        },
      },
      { new: true, runValidators: true },
    );

    return createSuccessResponse({ reward: reward!.toJSON() });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE — removes a segment.
 *
 * Blocked once the segment has issued rewards, since those rows
 * reference it for the audit trail. Deactivating takes it off the wheel
 * without breaking history.
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");
    await requireManageSpinAndWin();

    await connectToDatabase();

    const issued = await CustomerRewardModel.countDocuments({
      reward_id: params.id,
    });
    if (issued > 0) {
      throw new BadRequestError(
        `This segment has issued ${issued} reward(s) and cannot be deleted. Deactivate it instead to remove it from the wheel.`,
      );
    }

    const reward = await SpinRewardModel.findByIdAndDelete(params.id);
    if (!reward) throw new NotFoundError("Reward segment not found");

    return createSuccessResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
