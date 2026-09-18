import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, BadRequestError } from "@/lib/errors/custom-errors";
import { requireManageSpinAndWin } from "@/features/admin/spin-and-win/lib/permissions";
import { uploadToSpaces } from "@/lib/uploadToCloud";

// ═══════════════════════════════════════════════════════════════
// POST /api/admin/spin-and-win/upload
// ═══════════════════════════════════════════════════════════════
// Segment artwork upload. Spaces credentials are server-only, so the
// browser hands the file here rather than talking to storage directly.

export const dynamic = "force-dynamic";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
// SVG is deliberately absent: it can carry script, and these files are
// served from our own CDN origin.
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");
    await requireManageSpinAndWin();

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new BadRequestError("Please select an image to upload");
    }
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      throw new BadRequestError(
        "Only JPG, PNG, WebP, GIF, and SVG images are allowed",
      );
    }
    if (file.size > MAX_IMAGE_SIZE) {
      throw new BadRequestError("Image size must be less than 5MB");
    }

    const result = await uploadToSpaces({
      file,
      folderName: "spin-and-win/segments",
    });

    if (!result.success || !result.url) {
      // The storage error itself is for the log, not the admin's screen.
      console.error("Segment image upload failed:", result.error);
      throw new BadRequestError("Image upload failed. Please try again.");
    }

    return createSuccessResponse({ url: result.url });
  } catch (error) {
    return handleApiError(error);
  }
}
