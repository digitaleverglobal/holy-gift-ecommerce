import type { Metadata } from "next";
import "./globals.css";
import { Poppins } from "next/font/google";
import GlobalToaster from "@/components/ToastContainer/ToastContainer";
import AuthProvider from "@/context/AuthProvider";
import SiteHeadScripts from "@/features/admin/SiteSettings/components/SiteHeadScripts.server";
import SiteFooterScripts from "@/features/admin/SiteSettings/components/SiteFooterScripts.server";
import { PermissionInitializer } from "@/components/PermissionInitializer";
import { getCachedSiteConfig } from "@/features/admin/content-management/lib/api/navbar-server";
import { getFullUrl } from "@/lib/uploadToCloud";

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

    return {
      title: siteConfig?.site_name || "Holy Gift",
      description: `${
        siteConfig?.site_name || "Holy Gift"
      } - Your One-Stop Shop for All Your Needs`,
      icons: {
        icon: getFullUrl(siteConfig?.favicon || "/favicon.ico"),
        shortcut: getFullUrl(siteConfig?.favicon || "/favicon.ico"),
        apple: getFullUrl(siteConfig?.favicon || "/apple-touch-icon.png"),
      },
    };
  } catch (error) {
    console.error("Error generating metadata:", error);
    return {
      title: "Holy Gift",
      description: "Holy Gift - Your One-Stop Shop for All Your Needs",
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
        <SiteHeadScripts />
      </head>
      <body className={`${poppins.className} no-scrollbar antialiased`}>
        {/* Footer noscript and footer scripts must be rendered immediately after
            the opening <body> so things like Google Tag Manager's noscript
            iframe appear in the correct place. */}
        <SiteFooterScripts />

        <AuthProvider>
          <PermissionInitializer />
          {children}
        </AuthProvider>

        <GlobalToaster />
      </body>
    </html>
  );
}
