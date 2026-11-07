import type { NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { createSuccessResponse, handleApiError } from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { requireMasterAdmin } from "@/features/admin/data-retention/server/guard";
import { DataRetentionRunModel } from "@/features/admin/data-retention/schema/dataRetentionRun.schema";
import {
  STALE_RUN_MS,
  executeRetentionRun,
  retentionBackupFile,
} from "@/features/admin/data-retention/server/retentionService";
import {
  BACKUP_VALID_MS,
  confirmationPhrase,
} from "@/features/admin/data-retention/lib/retentionPlan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  password: z.string().min(1, "Password is required"),
  confirmation: z.string().min(1, "Type the confirmation phrase"),
});

/**
 * POST: deletes the records in the backup. Needs a complete backup from the
 * last hour, the masteradmin password and the typed phrase. Runs in the
 * background; GET /runs shows progress. An interrupted run (no heartbeat for
 * 5 minutes) can be started again and continues where it stopped.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireMasterAdmin();
    const { id } = await params;
    if (!isValidObjectId(id)) throw new NotFoundError("Cleanup not found");
    const { password, confirmation } = bodySchema.parse(await req.json());
    await connectToDatabase();

    const admin = await AdminModel.findById(session.user._id).select("+password");
    if (!admin || !(await admin.comparePassword(password))) {
      throw new AuthorizationError("Invalid password");
    }

    const run = await DataRetentionRunModel.findById(id).lean();
    if (!run) throw new NotFoundError("Cleanup not found");

    if (confirmation.trim() !== confirmationPhrase(run.months)) {
      throw new BadRequestError(`Type exactly: ${confirmationPhrase(run.months)}`);
    }

    const now = Date.now();
    const interrupted =
      run.status === "running" &&
      (!run.heartbeat_at || now - new Date(run.heartbeat_at).getTime() > STALE_RUN_MS);
    const retryAfterFailure =
      run.status === "failed" && !!run.backup_completed_at && !!run.backup_downloaded_at;

    if (run.status === "running" && !interrupted) {
      throw new BadRequestError("This cleanup is already running");
    }
    if (run.status === "completed") {
      throw new BadRequestError("This cleanup has already finished");
    }
    if (!interrupted && !retryAfterFailure) {
      if (run.status !== "backup_ready" || !run.backup_completed_at) {
        throw new BadRequestError("Create the backup first");
      }
      if (now - new Date(run.backup_completed_at).getTime() > BACKUP_VALID_MS) {
        throw new BadRequestError("The backup is more than an hour old. Create a new one");
      }
      if (!run.backup_downloaded_at) {
        throw new BadRequestError("Download the backup file first");
      }
    }
    // Every deletion needs its backup to still exist on the server
    if (!(await retentionBackupFile(run))) {
      throw new BadRequestError("The backup file is missing on the server. Create the backup again");
    }

    const otherRunning = await DataRetentionRunModel.exists({
      _id: { $ne: id },
      status: "running",
      heartbeat_at: { $gt: new Date(now - STALE_RUN_MS) },
    });
    if (otherRunning) throw new BadRequestError("Another cleanup is running");

    // Claim the run atomically so a double click cannot start it twice
    const claimed = await DataRetentionRunModel.findOneAndUpdate(
      { _id: id, status: run.status, heartbeat_at: run.heartbeat_at ?? null },
      {
        $set: {
          status: "running",
          started_at: run.started_at ?? new Date(),
          heartbeat_at: new Date(),
        },
        $unset: { error: 1, finished_at: 1 },
      },
      { new: true },
    );
    if (!claimed) throw new BadRequestError("This cleanup was just started elsewhere");

    // Background: the server keeps running it after this response
    executeRetentionRun(id).catch((error) =>
      console.error(`[data-retention] Cleanup ${id} failed:`, error),
    );

    return createSuccessResponse(
      { _id: id, status: "running" },
      StatusCodes.ACCEPTED,
      "Cleanup started",
    );
  } catch (error) {
    return handleApiError(error);
  }
}
