import { cookies } from "next/headers";

export default async function SiteFooterScripts() {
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
      console.error(
        "Failed to fetch site-setting for footer, status:",
        response.status
      );
      return null;
    }

    const result = await response.json();
    const cfg = result?.data || null;
    if (!cfg) return null;

    return (
      <>
        {/* Google Tag Manager NoScript - should be right after <body> */}
        {cfg.googleTagManager?.enabled && cfg.googleTagManager.containerId && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${cfg.googleTagManager.containerId}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
        )}

        {/* Facebook Pixel NoScript */}
        {cfg.facebookPixel?.enabled && cfg.facebookPixel.pixelId && (
          <noscript>
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              src={`https://www.facebook.com/tr?id=${cfg.facebookPixel.pixelId}&ev=PageView&noscript=1`}
              alt="fb-pixel-noscript"
            />
          </noscript>
        )}

        {/* Footer Code */}
        {cfg.footerCode && (
          <div dangerouslySetInnerHTML={{ __html: cfg.footerCode }} />
        )}

        {/* Custom JS to run in the page (server-inserted script) */}
        {cfg.customJS && (
          <script dangerouslySetInnerHTML={{ __html: cfg.customJS }} />
        )}
      </>
    );
  } catch (error) {
    console.error("SiteFooterScripts.server error:", error);
    return null;
  }
}
