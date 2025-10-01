import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import { getCachedSocialLinks } from "@/features/admin/content-management/components/SocialLinksData";
import SocialLinksPageSkeleton from "@/features/admin/content-management/components/SocialLinksPageSkeleton";
import SocialLinksPage from "@/features/admin/content-management/components/SocialLinksPage";

export default async function Page() {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Content Management", href: "/admin/content-management" },
    { label: "Social Links", href: "/admin/content-management/social-links" },
  ];

  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return <div className="p-4">Unauthorized</div>;
    }

    // Fetch social links data
    const socialLinksResponse = await getCachedSocialLinks();

    return (
      <>
        <AccessWrapperNew
          permissionCode={PERMISSIONS.CONTENT_MANAGEMENT.SOCIAL_LINKS}
          loader={<SocialLinksPageSkeleton />}
        >
          <Breadcrumbs items={breadcrumbsItems} />
          <SocialLinksPage socialLinksResponse={socialLinksResponse} />
        </AccessWrapperNew>
      </>
    );
  } catch (error) {
    return (
      <div className="container mx-auto p-6">
        <Breadcrumbs items={breadcrumbsItems} />
        <div className="text-red-500 text-center">
          Failed to load social links data. Please check your network or API
          configuration and try again.
        </div>
      </div>
    );
  }
}
