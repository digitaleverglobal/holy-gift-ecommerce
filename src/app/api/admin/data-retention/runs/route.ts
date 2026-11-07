import type { NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { createSuccessResponse, handleApiError } from "@/lib/errors/error-handler";
import { BadRequestError } from "@/lib/errors/custom-errors";
import { requireMasterAdmin } from "@/features/admin/data-retention/server/guard";
import { DataRetentionRunModel } from "@/features/admin/data-retention/schema/dataRetentionRun.schema";
import {
  RETENTION_MONTH_OPTIONS,
  computeCutoff,
} from "@/features/admin/data-retention/lib/retentionPlan";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  months: z.number().refine((m) => (RETENTION_MONTH_OPTIONS as readonly number[]).includes(m), {
    message: `Months must be one of ${RETENTION_MONTH_OPTIONS.join(", ")}`,
  }),
});

// GET: recent cleanups, newest first (the permanent record)
export async function GET() {
  try {
    await requireMasterAdmin();
    await connectToDatabase();
    const runs = await DataRetentionRunModel.find({})
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    return createSuccessResponse(runs);
  } catch (error) {
    return handleApiError(error);
  }
}

// POST: start a cleanup. Fixes the cutoff; the backup is the next step.
export async function POST(req: NextRequest) {
  try {
    const session = await requireMasterAdmin();
    const { months } = bodySchema.parse(await req.json());
    await connectToDatabase();

    const running = await DataRetentionRunModel.exists({ status: "running" });
    if (running) throw new BadRequestError("A cleanup is already running");

    // A new cleanup replaces one that never started deleting
    await DataRetentionRunModel.updateMany(
      { status: { $in: ["awaiting_backup", "backup_ready"] } },
      {
        $set: {
          status: "cancelled",
          finished_at: new Date(),
          error: "Replaced by a newer cleanup",
        },
      },
    );

    const run = await DataRetentionRunModel.create({
      months,
      cutoff: computeCutoff(months),
      status: "awaiting_backup",
      created_by: session.user._id,
      created_by_email: session.user.email,
    });
    return createSuccessResponse(run.toObject(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
