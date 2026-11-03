import type { Metadata } from "next";
import "./globals.css";
import { Poppins } from "next/font/google";
import GlobalToaster from "@/components/ToastContainer/ToastContainer";
import AuthProvider from "@/context/AuthProvider";
import SiteGoogleTagManager from "@/features/admin/SiteSettings/components/SiteGoogleTagManager";
import { PermissionInitializer } from "@/components/PermissionInitializer";
import { FacebookTrackingInitializer } from "@/components/FacebookTrackingInitializer";
import { getCachedSiteConfig } from "@/features/admin/content-management/lib/api/navbar-server";
import { getFullUrl } from "@/lib/uploadToCloud";
import { getSiteSettings } from "@/lib/site-settings/server";

// Force dynamic rendering for root layout since it uses cookies
export const dynamic = "force-dynamic";
export const revalidate = 0;

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  try {
    const siteConfigResponse = await getCachedSiteConfig();
    const siteConfig =
      siteConfigResponse?.status && siteConfigResponse?.data?.site_config
        ? siteConfigResponse.data.site_config
        : null;

    const siteName =
      siteConfig?.site_name || (await getSiteSettings()).siteName;

    return {
      title: siteName,
      description: `${siteName} - Your One-Stop Shop for All Your Needs`,
      icons: {
        icon: siteConfig?.favicon ? getFullUrl(siteConfig.favicon) : "/favicon.ico",
        shortcut: siteConfig?.favicon ? getFullUrl(siteConfig.favicon) : "/favicon.ico",
        apple: "/apple-touch-icon.png",
      },
    };
  } catch (error) {
    console.error("Error generating metadata:", error);
    // Reads the database directly and never throws
    const { siteName } = await getSiteSettings();
    return {
      title: siteName,
      description: `${siteName} - Your One-Stop Shop for All Your Needs`,
    };
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <SiteGoogleTagManager />
      </head>
      <body className={`${poppins.className} no-scrollbar antialiased`}>
        <AuthProvider>
          <PermissionInitializer />
          <FacebookTrackingInitializer />
          {children}
        </AuthProvider>

        <GlobalToaster />
      </body>
    </html>
  );
}
