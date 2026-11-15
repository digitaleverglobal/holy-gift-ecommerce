import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { OrderDetailsProps } from "../types";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import {
  formatProductCostCell,
  type OrderProductCost,
} from "../utils/productCost";

interface ExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  selectedOrders: OrderDetailsProps[];
}

interface ExportField {
  key: string;
  label: string;
  selected: boolean;
}

const DEFAULT_EXPORT_FIELDS: ExportField[] = [
  { key: "order_id", label: "Order ID", selected: true },
  { key: "source", label: "Source", selected: true },
  { key: "date", label: "Date", selected: true },
  { key: "status", label: "Status", selected: true },
  { key: "name", label: "Name", selected: true },
  { key: "mobile_number", label: "Mobile Number", selected: true },
  { key: "address", label: "Address", selected: true },
  { key: "email", label: "Email", selected: true },
  { key: "order_total", label: "Order Total", selected: true },
  { key: "paid_amount", label: "Paid Amount", selected: true },
  { key: "collect_amount", label: "Collect Amount", selected: true },
  { key: "ordered_products", label: "Ordered Products", selected: true },
  // Fetched from the server on export; needs the purchase permission too
  { key: "product_cost", label: "Product Cost", selected: false },
  { key: "delivery_note", label: "Delivery Note", selected: true },
  { key: "staff_note", label: "Staff Note", selected: true },
  { key: "packing_note", label: "Packing Note", selected: true },
  { key: "courier", label: "Courier", selected: true },
  { key: "courier_invoice", label: "Courier Invoice", selected: true },
  { key: "courier_invoice_2", label: "Courier Invoice 2", selected: true },
  {
    key: "courier_charge_collected",
    label: "Courier Charge Collected",
    selected: true,
  },
  {
    key: "courier_charge_to_me",
    label: "Courier Charge to Me",
    selected: true,
  },
  { key: "courier_status", label: "Courier Status", selected: true },
  { key: "ip_address", label: "IP Address", selected: true },
  { key: "assign_to", label: "Assign to", selected: true },
  { key: "courier_score", label: "Courier Score", selected: true },
];

const ExportDialog: React.FC<ExportDialogProps> = ({
  isOpen,
  onClose,
  selectedOrders,
}) => {
  const [exportFields, setExportFields] = useState<ExportField[]>(
    DEFAULT_EXPORT_FIELDS
  );
  const [isExporting, setIsExporting] = useState(false);

  // Product cost per order id, over all items (the table loads at most 5)
  const fetchProductCosts = async (): Promise<
    Record<string, OrderProductCost>
  > => {
    const response = await fetch("/api/admin/order-management/product-cost", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order_ids: selectedOrders.map((order) => order._id),
      }),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.success) {
      throw new Error(
        result?.error?.message || "Could not load product cost"
      );
    }
    return result.data || {};
  };

  const handleFieldToggle = (key: string) => {
    setExportFields((prev) =>
      prev.map((field) =>
        field.key === key ? { ...field, selected: !field.selected } : field
      )
    );
  };

  const handleMarkAll = () => {
    setExportFields((prev) =>
      prev.map((field) => ({ ...field, selected: true }))
    );
  };

  const handleUnmarkAll = () => {
    setExportFields((prev) =>
      prev.map((field) => ({ ...field, selected: false }))
    );
  };

  const formatOrderData = (
    order: OrderDetailsProps,
    productCosts: Record<string, OrderProductCost>
  ) => {
    const formattedData: any = {};

    exportFields.forEach((field) => {
      if (!field.selected) return;

      switch (field.key) {
        case "order_id":
          formattedData["Order ID"] = order.invoice_id || "";
          break;
        case "source":
          formattedData["Source"] = order.order_source?.name || "";
          break;
        case "date":
          formattedData["Date"] = new Date(
            order.createdAt
          ).toLocaleDateString();
          break;
        case "status":
          formattedData["Status"] = order.order_status || "";
          break;
        case "name":
          formattedData["Name"] = order.customer?.name || "";
          break;
        case "mobile_number":
          formattedData["Mobile Number"] = order.customer?.phone || "";
          break;
        case "address":
          formattedData["Address"] = order.shipping_address || "";
          break;
        case "email":
          formattedData["Email"] = (order.customer as any)?.email || "";
          break;
        case "order_total":
          formattedData["Order Total"] = order.grand_total || 0;
          break;
        case "paid_amount":
          formattedData["Paid Amount"] = order.paid_amount || 0;
          break;
        case "collect_amount":
          formattedData["Collect Amount"] = order.due_amount || 0;
          break;
        case "ordered_products":
          const products =
            order.items
              ?.map((item) => {
                const variant = item.product_variant_id;
                const product = variant?.product_id;
                return `${item.quantity}x ${product?.title || ""} ${
                  variant?.SKU ? `(${variant.SKU})` : ""
                }`;
              })
              .join(", ") || "";
          formattedData["Ordered Products"] = products;
          break;
        case "product_cost":
          formattedData["Product Cost"] = formatProductCostCell(
            productCosts[order._id]
          );
          break;
        case "delivery_note":
          formattedData["Delivery Note"] = (order as any).delivery_note || "";
          break;
        case "staff_note":
          formattedData["Staff Note"] = order.staff_note?.content || "";
          break;
        case "packing_note":
          formattedData["Packing Note"] = (order as any).packing_note || "";
          break;
        case "courier":
          formattedData["Courier"] = order.courier || "";
          break;
        case "courier_invoice":
          formattedData["Courier Invoice"] =
            (order as any).courier_inv_id || "";
          break;
        case "courier_invoice_2":
          formattedData["Courier Invoice 2"] =
            (order as any).courier_inv_id_2 || "";
          break;
        case "courier_charge_collected":
          formattedData["Courier Charge Collected"] =
            (order as any).courier_charge_collected || 0;
          break;
        case "courier_charge_to_me":
          formattedData["Courier Charge to Me"] =
            (order as any).courier_charge_to_me || 0;
          break;
        case "courier_status":
          formattedData["Courier Status"] = (order as any).courier_status || "";
          break;
        case "ip_address":
          formattedData["IP Address"] = (order as any).user_ip || "";
          break;
        case "assign_to":
          formattedData["Assign to"] = order.assigned_to?.name || "";
          break;
        case "courier_score":
          // Note: Courier history is now fetched on-demand in frontend
          // Export will show "N/A" for courier score since it's not pre-loaded
          // To include courier score in export, fetch courier history first
          formattedData["Courier Score"] = "N/A";
          break;
        default:
          break;
      }
    });

    return formattedData;
  };

  const handleExport = async () => {
    if (selectedOrders.length === 0) {
      toast.error("No orders selected for export!");
      return;
    }

    const selectedFieldsCount = exportFields.filter(
      (field) => field.selected
    ).length;
    if (selectedFieldsCount === 0) {
      toast.error("Please select at least one field to export!");
      return;
    }

    setIsExporting(true);
    try {
      const wantsCost = exportFields.some(
        (field) => field.key === "product_cost" && field.selected
      );
      let productCosts: Record<string, OrderProductCost> = {};
      if (wantsCost) {
        try {
          productCosts = await fetchProductCosts();
        } catch (error) {
          toast.error(
            error instanceof Error ? error.message : "Could not load product cost"
          );
          return;
        }
      }

      // Format data for export
      const exportData = selectedOrders.map((order) =>
        formatOrderData(order, productCosts)
      );

      // Create workbook and worksheet
      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(exportData);

      // Set column widths for better readability
      const columnWidths = Object.keys(exportData[0] || {}).map((key) => ({
        wpx: key.length > 20 ? 200 : Math.max(key.length * 10, 100),
      }));
      worksheet["!cols"] = columnWidths;

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, "Orders Export");

      // Generate filename with current date
      const currentDate = new Date().toISOString().split("T")[0];
      const filename = `orders_export_${currentDate}.xlsx`;

      // Save file
      XLSX.writeFile(workbook, filename);

      toast.success(`${selectedOrders.length} orders exported successfully!`);
      onClose();
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export orders. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Export Options
          </DialogTitle>
          <p className="text-sm text-gray-600 text-medium">
            Selected {selectedOrders.length} orders for export
          </p>
        </DialogHeader>

        <div className="py-4">
          {/* Control buttons */}
          <div className="flex justify-end gap-2 mb-4">
            <Button
              variant="outline"
              size="sm"
              onClick={handleMarkAll}
              className="w-fit"
            >
              Mark All
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleUnmarkAll}
              className="w-fit"
            >
              Unmark All
            </Button>
          </div>

          {/* Export fields grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mb-6">
            {exportFields.map((field) => (
              <div key={field.key} className="flex items-center space-x-2">
                <Checkbox
                  id={field.key}
                  checked={field.selected}
                  onCheckedChange={() => handleFieldToggle(field.key)}
                  className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                />
                <label
                  htmlFor={field.key}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  {field.label}
                </label>
              </div>
            ))}
          </div>

          {/* Export actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleExport}
              disabled={isExporting}
              className="bg-rose-600 hover:bg-rose-700 text-white"
            >
              {isExporting ? "Exporting..." : "Export Excel"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ExportDialog;
