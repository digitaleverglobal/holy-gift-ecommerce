import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import EditCustomerForm from "@/features/admin/customers/components/edit-customer-form";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  getCustomerByIdServer,
  getCustomerTagsServer,
} from "@/features/admin/customers/lib/api/getCustomersServer";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
interface PageProps {
  params: {
    id: string;
  };
}

export default async function EditCustomerPage({ params }: PageProps) {
  const { id } = await params;
  const session = await getServerAuthSession();

  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  console.log(id, "<-id");
  try {
    const [customerResponse, tagsResponse] = await Promise.all([
      getCustomerByIdServer(id),
      getCustomerTagsServer(),
    ]);
    console.log(customerResponse, "<customerResponse>");
    console.log(tagsResponse, "<tagsResponse>");
    if (!customerResponse.status) {
      return (
        <div className="p-4">
          <div className="text-center text-red-500">
            <h2 className="text-xl font-semibold mb-2">Customer Not Found</h2>
            <p>The requested customer could not be found.</p>
          </div>
        </div>
      );
    }

    const breadcrumbsItems = [
      { label: "Dashboard", href: "/admin/dashboard" },
      { label: "User Management", href: "/admin/user-management" },
      { label: "Customers", href: "/admin/user-management/customers" },
      {
        label: "Edit Customer",
        href: `/admin/user-management/customers/edit/${id}`,
      },
    ];

    return (
      <>
        <Breadcrumbs items={breadcrumbsItems} />
        <AccessWrapperNew permissionCode={PERMISSIONS.CUSTOMER.VIEW}>
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">
                Edit Customer
              </h1>
              <p className="text-gray-600">
                Update customer profile and information.
              </p>
            </div>
            <EditCustomerForm
              customerData={customerResponse.data}
              customerTags={tagsResponse.success ? tagsResponse.data : []}
            />
          </div>
        </AccessWrapperNew>
      </>
    );
  } catch (error) {
    console.error("Error fetching data:", error);
    return (
      <div className="p-4">
        <div className="text-center text-red-500">
          <h2 className="text-xl font-semibold mb-2">Error Loading Customer</h2>
          <p>Failed to load customer data. Please try again later.</p>
        </div>
      </div>
    );
  }
}
