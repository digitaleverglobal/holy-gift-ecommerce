import { after } from "next/server";
import { connectToDatabase } from "@/database/db";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { checkWooWebhookHealth } from "@/integrations/woocommerce/webhookHealth";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { hasPermission } from "@/lib/permissions/server";

// The navbar polls this from every admin page, so it only reads the stored
// result. A result older than this is refreshed from WooCommerce after the
// response is sent.
const STALE_AFTER_MS = 15 * 60 * 1000;

/**
 * Webhook health of every connected WooCommerce store, for the admin navbar
 * warning. Lists only stores with a problem.
 */
export async function GET() {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");
    if (!(await hasPermission(PERMISSIONS.SETTINGS.GENERAL))) {
      throw new AuthorizationError();
    }
    await connectToDatabase();

    const connectedFilter = {
      platform: "woocommerce",
      status: { $nin: ["connecting", "disconnected", "auth_error"] },
    };
    const stores = await ConnectedStoreModel.find(connectedFilter)
      .select("display_name webhook_health")
      .lean();

    // Claim stale stores atomically so concurrent polls from many admins
    // trigger one WooCommerce check per store, not one each.
    const cutoff = new Date(Date.now() - STALE_AFTER_MS);
    const claimed: string[] = [];
    for (const store of stores) {
      const checkedAt = store.webhook_health?.checked_at;
      if (checkedAt && checkedAt >= cutoff) continue;
      const claim = await ConnectedStoreModel.updateOne(
        {
          _id: store._id,
          $or: [
            { "webhook_health.checked_at": { $exists: false } },
            { "webhook_health.checked_at": { $lt: cutoff } },
          ],
        },
        { $set: { "webhook_health.checked_at": new Date() } },
      );
      if (claim.modifiedCount) claimed.push(store._id.toString());
    }
    if (claimed.length) {
      after(async () => {
        await Promise.allSettled(claimed.map((id) => checkWooWebhookHealth(id)));
      });
    }

    const issues = stores
      .filter(
        (store) =>
          store.webhook_health?.problems?.length ||
          store.webhook_health?.error_message,
      )
      .map((store) => ({
        _id: store._id.toString(),
        display_name: store.display_name,
        problems: store.webhook_health?.problems || [],
        error_message: store.webhook_health?.error_message,
        checked_at: store.webhook_health?.checked_at,
      }));

    return createSuccessResponse({ issues });
  } catch (error) {
    return handleApiError(error);
  }
}
