import type { NextRequest } from "next/server";
import { z } from "zod";
import { createSuccessResponse, handleApiError } from "@/lib/errors/error-handler";
import { requireMasterAdmin } from "@/features/admin/data-retention/server/guard";
import { previewRetention } from "@/features/admin/data-retention/server/retentionService";
import { RETENTION_MONTH_OPTIONS } from "@/features/admin/data-retention/lib/retentionPlan";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  months: z.number().refine((m) => (RETENTION_MONTH_OPTIONS as readonly number[]).includes(m), {
    message: `Months must be one of ${RETENTION_MONTH_OPTIONS.join(", ")}`,
  }),
});

// POST: how many records each module would lose. Counts only, nothing changes.
export async function POST(req: NextRequest) {
  try {
    await requireMasterAdmin();
    const { months } = bodySchema.parse(await req.json());
    return createSuccessResponse(await previewRetention(months));
  } catch (error) {
    return handleApiError(error);
  }
}
