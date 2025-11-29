import type { Metadata } from "next";
import "./globals.css";
import {
  Inter,
  Poppins,
  Noto_Sans_Bengali,
  Hind_Siliguri,
} from "next/font/google";
import GlobalToaster from "@/components/ToastContainer/ToastContainer";
import AuthProvider from "@/context/AuthProvider";
import SiteHeadScripts from "@/features/admin/SiteSettings/components/SiteHeadScripts";
import SiteFooterScripts from "@/features/admin/SiteSettings/components/SiteFooterScripts";
import { PermissionInitializer } from "@/components/PermissionInitializer";
import { getCachedSiteConfig } from "@/features/admin/content-management/lib/api/navbar-server";

// Force dynamic rendering for root layout since it uses cookies
export const dynamic = "force-dynamic";
export const revalidate = 0;

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali"],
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
        icon: siteConfig?.favicon || "/favicon.ico",
        shortcut: siteConfig?.favicon || "/favicon.ico",
        apple: siteConfig?.favicon || "/apple-touch-icon.png",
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
        <AuthProvider>
          <PermissionInitializer />
          {children}
        </AuthProvider>

        <GlobalToaster />
        <SiteFooterScripts />
      </body>
    </html>
  );
}
