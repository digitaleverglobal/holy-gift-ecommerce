"use client";

// This component wraps OrderDetailsTable and intercepts navigation to point to COD change details pages
import { OrderDetailsTable } from "../../orders/components/OrderDetailsTable";
import { IOrderSelectorProps, OrderDetailsProps } from "../../orders/types";
import { IInvoiceSettings } from "@/features/admin/invoice/types/invoice.types";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

interface CODChangeOrderDetailsTableProps {
  employee: IOrderSelectorProps[];
  data: OrderDetailsProps[];
  total: number;
  page: number;
  invoiceSettings?: IInvoiceSettings;
  siteConfig?: any;
}

export function CODChangeOrderDetailsTable({
  data,
  employee,
  total,
  page,
  invoiceSettings,
  siteConfig,
}: CODChangeOrderDetailsTableProps) {
  const router = useRouter();

  // Intercept all clicks on links to order details and redirect to COD change details
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const link = target.closest('a[href*="/admin/order-management/"]');

      if (link && link instanceof HTMLAnchorElement) {
        const href = link.getAttribute("href");

        // Check if it's a regular order-management link (not already a cod-change link)
        if (
          href &&
          href.includes("/admin/order-management/") &&
          !href.includes("/cod-change/")
        ) {
          // Extract the order ID from the URL
          const match = href.match(/\/admin\/order-management\/([^/?]+)/);
          if (match && match[1]) {
            e.preventDefault();
            e.stopPropagation();
            // Navigate to COD change details instead
            router.push(`/admin/order-management/cod-change/${match[1]}`);
          }
        }
      }
    };

    // Add event listener to intercept link clicks
    document.addEventListener("click", handleClick, true);

    return () => {
      document.removeEventListener("click", handleClick, true);
    };
  }, [router]);

  return (
    <OrderDetailsTable
      data={data}
      employee={employee}
      total={total}
      page={page}
      invoiceSettings={invoiceSettings}
      siteConfig={siteConfig}
    />
  );
}
