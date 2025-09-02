import TestOrderTable from "@/features/admin/invoice/components/TestOrderTable";
import OrderTable from "@/features/admin/invoice/components/TestOrderTable";
import { getOrCreateInvoiceSettings } from "@/features/admin/invoice/lib/api/invoiceSettingsServer";
import React from "react";

const page = async () => {
  const invoiceSettings = await getOrCreateInvoiceSettings();
  return (
    <div>
      <TestOrderTable invoiceSettings={invoiceSettings.data} />
    </div>
  );
};

export default page;
