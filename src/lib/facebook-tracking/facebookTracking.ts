/**
 * Facebook Ad Tracking Utility
 *
 * This utility captures Facebook ad tracking parameters from URL query strings
 * and stores them for later use during order creation.
 *
 * Supported Parameters:
 * - fbclid: Facebook Click ID (automatically added by Facebook)
 * - utm_id: Ad Account ID (when configured in Facebook Ads Manager)
 * - utm_campaign: Campaign ID (when configured in Facebook Ads Manager)
 * - utm_content: Ad Set ID (when configured in Facebook Ads Manager)
 * - utm_term: Ad ID (when configured in Facebook Ads Manager)
 * - utm_source: Traffic source (e.g., "fb")
 * - utm_medium: Traffic medium (e.g., "paid")
 */

import { IFacebookAdTracking } from "@/features/admin/orders/types/orderType";

const FACEBOOK_TRACKING_KEY = "fb_ad_tracking";
const FACEBOOK_TRACKING_EXPIRY = 30 * 60 * 1000; // 30 minutes in milliseconds

/**
 * Parse URL parameters to extract Facebook ad tracking data
 */
export function parseFacebookTrackingParams(url?: string): IFacebookAdTracking | null {
  try {
    const urlObj = url ? new URL(url) : window.location;
    const params = new URLSearchParams(urlObj.search);

    const trackingData: IFacebookAdTracking = {};

    // Extract Facebook Click ID (fbclid)
    const fbclid = params.get("fbclid");
    if (fbclid) {
      trackingData.click_id = fbclid;
    }

    // Extract UTM parameters that Facebook sends
    const utmSource = params.get("utm_source");
    const utmMedium = params.get("utm_medium");

    // Only process if this is from Facebook paid traffic
    if (utmSource === "fb" || utmMedium === "paid" || fbclid) {
      // Ad Account ID (from utm_id)
      const utmId = params.get("utm_id");
      if (utmId) {
        trackingData.ad_account_id = utmId;
      }

      // Campaign ID (from utm_campaign)
      const utmCampaign = params.get("utm_campaign");
      if (utmCampaign) {
        trackingData.campaign_id = utmCampaign;
      }

      // Ad Set ID (from utm_content)
      const utmContent = params.get("utm_content");
      if (utmContent) {
        trackingData.adset_id = utmContent;
      }

      // Ad ID (from utm_term)
      const utmTerm = params.get("utm_term");
      if (utmTerm) {
        trackingData.ad_id = utmTerm;
      }

      // Only set captured_at if we have meaningful tracking data
      if (Object.keys(trackingData).length > 0) {
        trackingData.captured_at = new Date();
        return trackingData;
      }
    }

    return null;
  } catch (error) {
    console.error("Error parsing Facebook tracking params:", error);
    return null;
  }
}

/**
 * Store Facebook tracking data in session storage
 */
export function storeFacebookTracking(trackingData: IFacebookAdTracking): void {
  try {
    if (typeof window === "undefined") return;

    const dataWithExpiry = {
      ...trackingData,
      stored_at: Date.now(),
    };

    sessionStorage.setItem(FACEBOOK_TRACKING_KEY, JSON.stringify(dataWithExpiry));
  } catch (error) {
    console.error("Error storing Facebook tracking data:", error);
  }
}

/**
 * Retrieve Facebook tracking data from session storage
 * Returns null if data is expired or doesn't exist
 */
export function getStoredFacebookTracking(): IFacebookAdTracking | null {
  try {
    if (typeof window === "undefined") return null;

    const stored = sessionStorage.getItem(FACEBOOK_TRACKING_KEY);
    if (!stored) return null;

    const parsed = JSON.parse(stored);
    const now = Date.now();

    // Check if data has expired
    if (parsed.stored_at && now - parsed.stored_at > FACEBOOK_TRACKING_EXPIRY) {
      sessionStorage.removeItem(FACEBOOK_TRACKING_KEY);
      return null;
    }

    // Remove stored_at before returning
    const { stored_at, ...trackingData } = parsed;
    return trackingData;
  } catch (error) {
    console.error("Error retrieving Facebook tracking data:", error);
    return null;
  }
}

/**
 * Clear Facebook tracking data from session storage
 */
export function clearFacebookTracking(): void {
  try {
    if (typeof window === "undefined") return;
    sessionStorage.removeItem(FACEBOOK_TRACKING_KEY);
  } catch (error) {
    console.error("Error clearing Facebook tracking data:", error);
  }
}

/**
 * Initialize Facebook tracking - call this when user lands on the site
 * Parses URL parameters and stores tracking data
 */
export function initializeFacebookTracking(): void {
  try {
    const trackingData = parseFacebookTrackingParams();
    if (trackingData) {
      storeFacebookTracking(trackingData);
      console.log("✅ Facebook tracking data stored:", trackingData);
    }
  } catch (error) {
    console.error("Error initializing Facebook tracking:", error);
  }
}

/**
 * Get Facebook tracking data for order creation
 * This retrieves stored tracking data and clears it after retrieval
 */
export function getFacebookTrackingForOrder(): IFacebookAdTracking | null {
  try {
    const trackingData = getStoredFacebookTracking();
    if (trackingData) {
      console.log("✅ Facebook tracking data retrieved for order:", trackingData);
      // Optionally clear after retrieval to prevent duplicate tracking
      // clearFacebookTracking();
    }
    return trackingData;
  } catch (error) {
    console.error("Error getting Facebook tracking for order:", error);
    return null;
  }
}

/**
 * Parse Facebook tracking from a URL string
 * Useful for server-side processing or manual tracking
 */
export function parseFacebookTrackingFromUrl(urlString: string): IFacebookAdTracking | null {
  try {
    return parseFacebookTrackingParams(urlString);
  } catch (error) {
    console.error("Error parsing Facebook tracking from URL:", error);
    return null;
  }
}

/**
 * Validate Facebook tracking data
 * Ensures the data structure is valid
 */
export function validateFacebookTracking(data: any): data is IFacebookAdTracking {
  if (!data || typeof data !== "object") return false;

  // Check if at least one tracking field exists
  const hasTrackingData = !!(
    data.ad_account_id ||
    data.campaign_id ||
    data.adset_id ||
    data.ad_id ||
    data.click_id
  );

  // Validate captured_at if present
  if (data.captured_at && !(data.captured_at instanceof Date)) {
    return false;
  }

  return hasTrackingData;
}
