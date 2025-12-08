import { cookies } from "next/headers";
import { GoogleTagManager } from "@next/third-parties/google";

export default async function SiteGoogleTagManager() {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL}/api/admin/site-setting`,
      {
        headers: {
          Cookie: cookieHeader,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      console.error("Failed to fetch site-setting, status:", response.status);
      return null;
    }

    const result = await response.json();
    const config = result?.data || null;

    if (!config) return null;

    // Only render GoogleTagManager if enabled and containerId is provided
    if (
      config.googleTagManager?.enabled &&
      config.googleTagManager?.containerId
    ) {
      return <GoogleTagManager gtmId={config.googleTagManager.containerId} />;
    }

    return null;
  } catch (error) {
    console.error("SiteGoogleTagManager error:", error);
    return null;
  }
}
