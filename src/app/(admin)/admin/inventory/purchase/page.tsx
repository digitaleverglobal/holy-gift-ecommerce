import ComingSoon from "@/components/Shared/ComingSoon";
import Link from "next/link";
import React from "react";

const page = () => {
  return (
    <div>
      <Link
        href="/admin/inventory/purchase/create"
        className="btn btn-primary bg-primary text-white mb-4 p-4 rounded-xl"
      >
        Create Purchase Order
      </Link>
      <ComingSoon feature="Purchase Inventory" />
    </div>
  );
};

export default page;
