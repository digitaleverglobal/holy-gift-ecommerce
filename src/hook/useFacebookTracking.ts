/**
 * React Hook for Facebook Ad Tracking
 *
 * This hook provides an easy way to initialize and access Facebook tracking data
 * in React components. It should be called early in the component tree (e.g., in a layout)
 * to ensure tracking data is captured when users land on the site from Facebook ads.
 */

import { useEffect, useState } from "react";
import { IFacebookAdTracking } from "@/features/admin/orders/types/orderType";
import {
  initializeFacebookTracking,
  getFacebookTrackingForOrder,
  getStoredFacebookTracking,
  parseFacebookTrackingParams,
} from "@/lib/facebook-tracking/facebookTracking";

interface UseFacebookTrackingReturn {
  trackingData: IFacebookAdTracking | null;
  isTrackingAvailable: boolean;
  initialize: () => void;
  getForOrder: () => IFacebookAdTracking | null;
  refresh: () => void;
  clear: () => void;
}

export function useFacebookTracking(): UseFacebookTrackingReturn {
  const [trackingData, setTrackingData] = useState<IFacebookAdTracking | null>(null);
  const [isTrackingAvailable, setIsTrackingAvailable] = useState(false);

  // Initialize tracking on mount
  useEffect(() => {
    initializeTracking();
  }, []);

  // Check for tracking data updates
  useEffect(() => {
    const checkTracking = () => {
      const data = getStoredFacebookTracking();
      setTrackingData(data);
      setIsTrackingAvailable(!!data);
    };

    checkTracking();
  }, []);

  const initializeTracking = () => {
    try {
      initializeFacebookTracking();
      const data = getStoredFacebookTracking();
      setTrackingData(data);
      setIsTrackingAvailable(!!data);
    } catch (error) {
      console.error("Failed to initialize Facebook tracking:", error);
    }
  };

  const getForOrder = () => {
    return getFacebookTrackingForOrder();
  };

  const refresh = () => {
    const data = parseFacebookTrackingParams();
    if (data) {
      setTrackingData(data);
      setIsTrackingAvailable(true);
    }
  };

  const clear = () => {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("fb_ad_tracking");
      setTrackingData(null);
      setIsTrackingAvailable(false);
    }
  };

  return {
    trackingData,
    isTrackingAvailable,
    initialize: initializeTracking,
    getForOrder,
    refresh,
    clear,
  };
}

/**
 * Hook to get Facebook tracking data for order creation
 * This is specifically designed to be used during checkout/order creation
 */
export function useFacebookTrackingForOrder(): IFacebookAdTracking | null {
  const [trackingData, setTrackingData] = useState<IFacebookAdTracking | null>(null);

  useEffect(() => {
    const data = getFacebookTrackingForOrder();
    setTrackingData(data);
  }, []);

  return trackingData;
}
