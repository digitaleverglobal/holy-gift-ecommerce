import { connectToDatabase } from "@/database/db";
import { SecuritySettingsModel } from "@/features/admin/security-settings/schema/securitySettings.schema";

// Cache to avoid excessive database queries
let cache: { status: boolean | null; expiry: number } = {
  status: null,
  expiry: 0,
};
const CACHE_DURATION = 60 * 1000; // 1 minute

/**
 * Check if safe mode is currently active
 * Uses 1-minute cache to avoid excessive database queries
 * @returns boolean indicating if safe mode is active
 */
export async function isSafeModeActive(): Promise<boolean> {
  const now = Date.now();

  // Return cached value if still valid
  if (cache.status !== null && cache.expiry > now) {
    return cache.status;
  }

  try {
    await connectToDatabase();
    const settings = await SecuritySettingsModel.findOne({});
    const safeMode = settings?.safeMode ?? false;

    // Update cache
    cache = {
      status: safeMode,
      expiry: now + CACHE_DURATION,
    };

    return safeMode;
  } catch (error) {
    console.error("Error checking safe mode:", error);
    return false; // Default to false on error
  }
}

/**
 * Clear the safe mode cache
 * Call this after updating safe mode settings to take effect immediately
 */
export function clearSafeModeCache(): void {
  cache = { status: null, expiry: 0 };
}
