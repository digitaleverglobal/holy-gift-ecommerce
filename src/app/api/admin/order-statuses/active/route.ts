import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { getRegistryPayload } from "@/features/admin/generalSettings/orderStatus/lib/orderStatusService";

// GET /api/admin/order-statuses/active
//
// Shared read endpoint for ALL admin consumers (no settings permission —
// every admin needs status labels/transitions for dropdowns, tabs, filters).
// Serves the full merged registry payload (built-ins + customs, active and
// inactive customs included for resolution). The client store keeps a 60s
// TTL copy and revalidates on any status CRUD write. Registry data is never
// put in the session token (plan §14) — it is served here.
//
// Safe mode serves built-ins only so order flows keep functioning.
export async function GET() {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();
    const payload = await getRegistryPayload({
      builtinsOnly: await isSafeModeActive(),
    });
    return createSuccessResponse(payload);
  } catch (error) {
    return handleApiError(error);
  }
}
