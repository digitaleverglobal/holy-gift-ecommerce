import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import AddCustomerForm from "@/features/admin/customers/components/add-customer-form";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import { getCustomerTagsServer } from "@/features/admin/customers/lib/api/getCustomersServer";

export default async function AddCustomerPage() {
  const session = await getServerAuthSession();

  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  try {
    const tagsResponse = await getCustomerTagsServer();

    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      { label: "User Management", href: "/admin/user-management" },
      { label: "Customers", href: "/admin/user-management/customers" },
      { label: "Add Customer", href: "/admin/user-management/customers/add" },
    ];

    return (
      <>
        {/* <AccessWrapper
          user={session.user}
          permissionCode={PERMISSIONS.CUSTOMER.CREATE}
          loader={<div>Loading...</div>}
        > */}
        <Breadcrumbs items={breadcrumbsItems} />
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              Add New Customer
            </h1>
            <p className="text-gray-600">
              Create a new customer profile with contact information and
              details.
            </p>
          </div>
          <AddCustomerForm
            customerTags={tagsResponse.success ? tagsResponse.data : []}
          />
        </div>
        {/* </AccessWrapper> */}
      </>
    );
  } catch (error) {
    console.error("Error fetching customer tags:", error);
    return (
      <div className="p-4">
        <div className="text-center text-red-500">
          <h2 className="text-xl font-semibold mb-2">Error Loading Page</h2>
          <p>Failed to load customer tags. Please try again later.</p>
        </div>
      </div>
    );
  }
}
