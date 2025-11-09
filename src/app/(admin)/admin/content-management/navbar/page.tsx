import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  getCachedNavbarItems,
  getCachedSiteConfig,
} from "@/features/admin/content-management/lib/api/navbar-server";
import NavbarPageSkeleton from "@/features/admin/content-management/components/NavbarPageSkeleton";
import NavbarPage from "@/features/admin/content-management/components/NavbarPage";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";

export default async function Page() {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Content Management", href: "/admin/content-management" },
    { label: "Navbar", href: "/admin/content-management/navbar" },
  ];

  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return <div className="p-4">Unauthorized</div>;
    }

    // Fetch navbar data
    const navbarResponse = await getCachedNavbarItems();

    // Fetch site configuration data
    const siteConfigResponse = await getCachedSiteConfig();

    return (
      <>
        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.CONTENT_MANAGEMENT.MANAGE}
        >
          <Breadcrumbs items={breadcrumbsItems} />
          <NavbarPage
            navbarResponse={navbarResponse}
            siteConfigResponse={siteConfigResponse}
          />
        </StrictUserPermissionsWrapper>
      </>
    );
  } catch (error) {
    return (
      <div className=" mx-auto p-6">
        <Breadcrumbs items={breadcrumbsItems} />
        <div className="text-red-500 text-center">
          Failed to load navbar data. Please check your network or API
          configuration and try again.
        </div>
      </div>
    );
  }
}
