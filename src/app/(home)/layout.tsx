import { Navigation } from "@/components/Shared/Navigation";
import { Footer } from "@/components/Shared/Footer";
import { getCachedSocialLinks } from "@/features/admin/content-management/components/SocialLinksData";

interface HomeLayoutProps {
  children: React.ReactNode;
}

export default async function HomeLayout({
  children,
}: Readonly<HomeLayoutProps>) {
  try {
    // Fetch social links for navigation
    const socialLinksResponse = await getCachedSocialLinks();
    const socialLinks = socialLinksResponse?.data?.social_links || [];

    return (
      <>
        <Navigation socialLinks={socialLinks} />
        <div className="bg-[#F6F4ED]">{children}</div>
        <Footer socialLinks={socialLinks} />
      </>
    );
  } catch (error) {
    console.error("Error fetching social links:", error);
    // Fallback to navigation without social links
    return (
      <>
        <Navigation socialLinks={[]} />
        <div className="bg-[#F6F4ED]">{children}</div>
        <Footer socialLinks={[]} />
      </>
    );
  }
}
