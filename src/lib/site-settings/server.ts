import "server-only";
import { connectToDatabase } from "@/database/db";
import { SiteConfigModel } from "@/database/models";
import {
  resolveSiteSettings,
  type SiteConfigFields,
  type SiteSettings,
} from "./resolve";

export type { SiteSettings } from "./resolve";

// Settings change rarely; a short cache keeps emails and checkout responses
// from querying them every time. Saving Site Configuration clears it.
const CACHE_MS = 60_000;
let cached: { value: SiteSettings; expires: number } | undefined;

/**
 * This site's brand and contact details for server code (API routes,
 * emails, background jobs). Never throws: falls back to defaults.
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  if (cached && cached.expires > Date.now()) return cached.value;
  try {
    await connectToDatabase();
    // Same document the Site Configuration API reads
    const config = await SiteConfigModel.findOne()
      .sort({ updatedAt: -1 })
      .select("site_name support_email customer_support_number")
      .lean<SiteConfigFields>();
    const value = resolveSiteSettings(config);
    cached = { value, expires: Date.now() + CACHE_MS };
    return value;
  } catch (error) {
    console.error("[site-settings] using defaults:", error);
    return resolveSiteSettings(null);
  }
}

export function invalidateSiteSettingsCache() {
  cached = undefined;
}
