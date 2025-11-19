import CustomersPageSkeleton from "@/features/admin/customers/components/CustomersPageSkeleton";
import React from "react";

const loading = () => {
  return (
    <>
      <CustomersPageSkeleton />
    </>
  );
};

export default loading;
