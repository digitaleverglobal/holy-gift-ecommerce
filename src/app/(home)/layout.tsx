import { Navigation } from "@/components/Shared/Navigation";
import { Footer } from "@/components/Shared/Footer";
import { getCachedSocialLinks } from "@/features/admin/content-management/components/SocialLinksData";
import { getCachedNavbarItems } from "@/features/admin/content-management/lib/api/navbar-server";
import { Suspense } from "react";
import NavigationSkeleton from "@/components/Shared/Skeletons/NavigationSkeleton";

interface HomeLayoutProps {
  children: React.ReactNode;
}

async function NavigationWrapper() {
  try {
    const [socialLinksResponse, navbarResponse] = await Promise.all([
      getCachedSocialLinks(),
      getCachedNavbarItems(),
    ]);

    const socialLinks = socialLinksResponse?.data?.social_links || [];
    const navbarItems = navbarResponse?.data?.navbar_items || [];

    return <Navigation socialLinks={socialLinks} navbarItems={navbarItems} />;
  } catch (error) {
    console.error("Error fetching navigation data:", error);

    return <Navigation socialLinks={[]} navbarItems={[]} />;
  }
}

export default async function HomeLayout({
  children,
}: Readonly<HomeLayoutProps>) {
  try {
    // Use the same data fetching for footer
    const socialLinksResponse = await getCachedSocialLinks();
    const socialLinks = socialLinksResponse?.data?.social_links || [];

    return (
      <>
        <Suspense fallback={<NavigationSkeleton />}>
          <NavigationWrapper />
        </Suspense>
        <div className="bg-[#F6F4ED]">{children}</div>
        <Footer socialLinks={socialLinks} />
      </>
    );
  } catch (error) {
    console.error("Error in layout:", error);
    return (
      <>
        <Navigation socialLinks={[]} navbarItems={[]} />
        <div className="bg-[#F6F4ED]">{children}</div>
        <Footer socialLinks={[]} />
      </>
    );
  }
}
