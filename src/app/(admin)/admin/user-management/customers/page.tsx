import CustomersPage from "@/features/admin/customers/components/customer-page";
import CustomersPageSkeleton from "@/features/admin/customers/components/CustomersPageSkeleton";
import AccessWrapper from "@/features/admin/permission/components/AccessWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import React from "react";

const page = async () => {
  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  return (
    <>
      <AccessWrapper
        user={session.user}
        permissionCode={PERMISSIONS.CUSTOMER.VIEW}
        loader={<CustomersPageSkeleton />}
      >
        <CustomersPage />
      </AccessWrapper>
    </>
  );
};

export default page;
