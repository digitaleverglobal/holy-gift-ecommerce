import type { NextRequest } from "next/server";
import { createReadStream } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { StatusCodes } from "http-status-codes";
import { isValidObjectId } from "mongoose";
import { createSuccessResponse, handleApiError } from "@/lib/errors/error-handler";
import { BadRequestError, NotFoundError } from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { requireMasterAdmin } from "@/features/admin/data-retention/server/guard";
import { DataRetentionRunModel } from "@/features/admin/data-retention/schema/dataRetentionRun.schema";
import {
  markRetentionBackupDownloaded,
  retentionBackupFile,
  startRetentionBackup,
} from "@/features/admin/data-retention/server/retentionService";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function loadRun(params: Promise<{ id: string }>) {
  const { id } = await params;
  if (!isValidObjectId(id)) throw new NotFoundError("Cleanup not found");
  await connectToDatabase();
  const run = await DataRetentionRunModel.findById(id).lean();
  if (!run) throw new NotFoundError("Cleanup not found");
  return { id, run };
}

/**
 * POST: writes the backup to a file on the server, in the background.
 * GET /runs shows when it is ready.
 */
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireMasterAdmin();
    const { id } = await loadRun(params);
    const { done } = await startRetentionBackup(id);
    done.catch((error) =>
      console.error(`[data-retention] Backup for cleanup ${id} failed:`, error),
    );
    return createSuccessResponse({ _id: id }, StatusCodes.ACCEPTED, "Backup started");
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * GET: downloads the finished backup file. Reading the file to the last byte
 * records the download, which the deletion requires.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireMasterAdmin();
    // Safe mode exists to stop data leaving the system
    if (await isSafeModeActive()) {
      throw new BadRequestError("Turn off safe mode to download the backup");
    }

    const { id, run } = await loadRun(params);
    if (run.status !== "backup_ready") {
      throw new BadRequestError("The backup is not ready");
    }
    const file = await retentionBackupFile(run);
    if (!file) {
      throw new BadRequestError("The backup file is missing on the server. Create the backup again");
    }

    const stream = createReadStream(file);
    stream.on("end", () => {
      // "end": the whole file was handed to the response, not cancelled midway
      if (!req.signal.aborted) {
        markRetentionBackupDownloaded(id, run.backup_file!).catch((error) =>
          console.error("[data-retention] Could not record the download:", error),
        );
      }
    });
    req.signal.addEventListener("abort", () => stream.destroy());

    return new Response(Readable.toWeb(stream) as unknown as ReadableStream, {
      headers: {
        "Content-Type": "application/gzip",
        "Content-Length": String(run.backup_size),
        "Content-Disposition": `attachment; filename="${path.basename(file)}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
