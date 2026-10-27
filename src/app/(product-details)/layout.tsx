import { Footer } from "@/components/Shared/Footer";
import { getCachedSocialLinks } from "@/features/admin/content-management/components/SocialLinksData";
import {
  getCachedNavbarItems,
  getCachedSiteConfig,
} from "@/features/admin/content-management/lib/api/navbar-server";
import { Suspense } from "react";
import NavigationSkeleton from "@/components/Shared/Skeletons/NavigationSkeleton";
import { TemplateSelectionModel } from "@/features/admin/theme/schema/templateSelectionSchema";
import { connectToDatabase } from "@/database/db";
import { NavigationLanding } from "@/features/client/landing/components/Template2/NavigationLanding";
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
      <NavigationLanding
        socialLinks={socialLinks}
        navbarItems={navbarItems}
        siteConfig={siteConfig}
      />
    );
  } catch (error) {
    console.error("Error fetching navigation data:", error);

    return (
      <NavigationLanding socialLinks={[]} navbarItems={[]} siteConfig={null} />
    );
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
  // Guard against a missing template selection — findOne() can return null
  // (fresh/empty DB), which previously crashed this whole route group.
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
        {/* bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 */}
        <div
          className={` ${
            templateNumber === 1
              ? "bg-[#F6F4ED]"
              : "bg-gradient-to-br from-gray-900 via-slate-800 to-gray-900"
          }`}
        >
          {children}
        </div>
        <Suspense fallback={<div className="h-96 bg-gray-100 animate-pulse" />}>
          <FooterWrapper />
        </Suspense>

        {/* 🎁 Spin & Win — this route group serves /product/[slug], so the
            launcher has to mount here too for product-page targeting (and
            the won-reward badge) to reach those pages. */}
        <SpinAndWinLauncher />
      </div>
    </>
  );
}
