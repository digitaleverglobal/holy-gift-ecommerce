"use client";

import { useEffect } from "react";
import { initializeFacebookTracking } from "@/lib/facebook-tracking/facebookTracking";

/**
 * FacebookTrackingInitializer Component
 *
 * This component should be placed in the root layout or a high-level layout component.
 * It automatically captures Facebook ad tracking parameters from the URL when users
 * land on the website from Facebook ads.
 *
 * The component:
 * 1. Runs on mount to capture URL parameters
 * 2. Stores tracking data in session storage
 * 3. Makes the data available during order creation
 *
 * Usage:
 * ```tsx
 * import { FacebookTrackingInitializer } from "@/components/FacebookTrackingInitializer";
 *
 * export default function RootLayout({ children }) {
 *   return (
 *     <html>
 *       <body>
 *         <FacebookTrackingInitializer />
 *         {children}
 *       </body>
 *     </html>
 *   );
 * }
 * ```
 */
export function FacebookTrackingInitializer() {
  useEffect(() => {
    // Initialize Facebook tracking on component mount
    try {
      initializeFacebookTracking();
    } catch (error) {
      console.error("Failed to initialize Facebook tracking:", error);
    }
  }, []);

  // This component doesn't render anything
  return null;
}
