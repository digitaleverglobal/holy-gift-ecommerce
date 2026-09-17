import { Navigation } from "@/components/Shared/Navigation";
import { Footer } from "@/components/Shared/Footer";
import { MobileBottomNav } from "@/components/Shared/MobileBottomNav";
import { getCachedSocialLinks } from "@/features/admin/content-management/components/SocialLinksData";
import {
  getCachedNavbarItems,
  getCachedSiteConfig,
} from "@/features/admin/content-management/lib/api/navbar-server";
import { Suspense } from "react";
import NavigationSkeleton from "@/components/Shared/Skeletons/NavigationSkeleton";
import { TemplateSelectionModel } from "@/features/admin/theme/schema/templateSelectionSchema";
import { connectToDatabase } from "@/database/db";
import { SpinAndWinLauncher } from "@/features/client/spin-and-win/components/SpinAndWinLauncher";

// Force dynamic rendering for all home pages
export const dynamic = "force-dynamic";
export const revalidate = 0;

interface HomeLayoutProps {
  children: React.ReactNode;
}

async function NavigationWrapper() {
  try {
    const [socialLinksResponse, navbarResponse, siteConfigResponse] =
      await Promise.all([
        getCachedSocialLinks(),
        getCachedNavbarItems(),
        getCachedSiteConfig(),
      ]);

    const socialLinks = socialLinksResponse?.data?.social_links || [];
    const navbarItems = navbarResponse?.data?.navbar_items || [];
    const siteConfig =
      siteConfigResponse?.status && siteConfigResponse?.data?.site_config
        ? siteConfigResponse.data.site_config
        : null;

    return (
      <Navigation
        socialLinks={socialLinks}
        navbarItems={navbarItems}
        siteConfig={siteConfig}
      />
    );
  } catch (error) {
    console.error("Error fetching navigation data:", error);

    return <Navigation socialLinks={[]} navbarItems={[]} siteConfig={null} />;
  }
}

async function FooterWrapper() {
  try {
    const [socialLinksResponse, siteConfigResponse] = await Promise.all([
      getCachedSocialLinks(),
      getCachedSiteConfig(),
    ]);

    const socialLinks = socialLinksResponse?.data?.social_links || [];
    const siteConfig =
      siteConfigResponse?.status && siteConfigResponse?.data?.site_config
        ? siteConfigResponse.data.site_config
        : null;

    return <Footer socialLinks={socialLinks} siteConfig={siteConfig} />;
  } catch (error) {
    console.error("Error fetching footer data:", error);
    return <Footer socialLinks={[]} siteConfig={null} />;
  }
}

export default async function HomeLayout({
  children,
}: Readonly<HomeLayoutProps>) {
  await connectToDatabase();
  const currentTemplate = await TemplateSelectionModel.findOne();

  let themeName;
  let templateNumber = currentTemplate?.template_number ?? 1;

  switch (templateNumber) {
    case 1:
      themeName = "template-1";
      break;
    case 2:
      themeName = "template-2";
      break;
    default:
      themeName = "template-1"; // Default to Theme One if no match found
      break;
  }

  return (
    <>
      <div data-theme={themeName}>
        <Suspense fallback={<NavigationSkeleton />}>
          <NavigationWrapper />
        </Suspense>

        <div
          className={` ${
            templateNumber === 1
              ? "bg-[#F6F4ED]"
              : "bg-[url('/bg2.jpg')] bg-repeat bg-contain"
          } pb-20 lg:pb-0`}
        >
          <div className="bg-white/85">{children}</div>
        </div>
        <Suspense fallback={<div className="h-96 bg-gray-100 animate-pulse" />}>
          <FooterWrapper />
        </Suspense>

        {/* Mobile Bottom Navigation */}
        <MobileBottomNav variant="home" />

        {/* 🎁 Spin & Win — renders nothing unless a campaign is live */}
        <SpinAndWinLauncher />
      </div>
    </>
  );
}
