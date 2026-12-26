"use client";
import {
  courierDisplayLabel,
  STEADFAST_RETURN_REQUEST,
} from "@/lib/delivery/steadfastStatus";
import {
  ColumnDef,
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { IOrderSelectorProps, OrderDetailsProps } from "../types";
import { Button } from "@/components/ui/button";
import React, { useCallback, useEffect, useState, useRef } from "react";
import { useTableStore } from "../utils/tableStore";
import { useOrderQueryStore } from "../utils/order-query-store";
import {
  Copy,
  Minus,
  Plus,
  Truck,
  Check,
  Printer,
  PhoneIncoming,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { VisibleOrderNote } from "./VisibleOrderNote";
import TableToolTip from "./TableToolTip";
import Link from "next/link";
import { toast } from "sonner";
import { FaPhone, FaWhatsapp } from "react-icons/fa";
import { Input } from "@/components/ui/input";
import { useRouter, useSearchParams } from "next/navigation";
import { SelectComboWithSearch } from "./SelectWithSearch";
import { useOrderStatuses } from "@/hooks/useOrderStatuses";
import { formatDate } from "../utils/lib";
import Pagination from "@/components/Shared/Pagination";
import TransferButton from "./TransferButton";
import { cn } from "@/lib/utils";
import ExportDialog from "./ExportDialog";
import { printInvoice } from "@/features/admin/invoice/lib/printInvoice";
import { IPrintInvoiceData } from "@/features/admin/invoice/lib/invoiceUtils";
import { IInvoiceSettings } from "@/features/admin/invoice/types/invoice.types";
import { SendSMSDialog } from "./SendSMSDialog";
import { Badge } from "@/components/ui/badge";
import {
  getCustomerLevel,
  getCustomerLevelIcon,
  getCustomerLevelTitle,
  getCustomerLevelBadgeClass,
} from "@/features/admin/customers/utils/customer";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionForStatusChange } from "@/features/admin/permission/lib/orderStatusPermission";
import { useCan } from "@/hook/useCan";
import {
  sendToSteadFast,
  getSteadfastAccounts,
} from "@/features/admin/order-details/actions/sendToSteadFast";
import { sendBulkToSteadFast } from "@/features/admin/order-details/actions/sendToSteadFastBulk";
import { Download, Loader2, RefreshCw } from "lucide-react";
import { copyWithFeedback } from "@/utils/copyUtils";
import { getLastInvoiceNotesByInvoiceIds } from "@/features/admin/invoice/server/getLastPackagingNoteForInvoice";
import { CourierHistoryDisplay } from "./CourierHistoryDisplay";
import {
  VirtualizedTable,
  shouldUseVirtualized,
} from "./VirtualizedOrderTable";
import { FraudCheckResult } from "@/lib/api/fraud-check";
import { SteadfastProgressDialog } from "./SteadfastProgressDialog";
import { PathaoBulkSend } from "./PathaoBulkSend";
import { UnlinkCourierDialog } from "./UnlinkCourierDialog";
import { FacebookTrackingBadge } from "@/components/Shared/FacebookTrackingBadge";
import { CrossSellBadge } from "@/components/Shared/CrossSellBadge";
import { BumpOrderBadge } from "@/components/Shared/BumpOrderBadge";
import { SpinWinBadge } from "@/components/Shared/SpinWinBadge";
import { calculateOrderTableSummary } from "../utils/orderTableSummary";
import { MAX_ORDER_PAGE_SIZE } from "../utils/chunkedOrders";
import { steadfastTrackingUrl } from "@/lib/delivery/steadfastTracking";

interface DataTableProps {
  onVisibleOrdersChange?: (ids: string[]) => void;
  ensureCompleteOrders?: (
    orders: OrderDetailsProps[],
    onProgress?: (loaded: number, total: number) => void,
  ) => Promise<OrderDetailsProps[]>;
  refreshKey?: unknown;
  // True while a large page is still loading chunks: "select all" would
  // silently leave out the orders that have not arrived yet.
  selectAllDisabled?: boolean;
  // A tab/filter/search/page change is loading new orders (see OrderPage)
  isNavigating?: boolean;
  startNavigation?: React.TransitionStartFunction;
  employee: IOrderSelectorProps[];
  data: OrderDetailsProps[];
  total: number;
  page: number;
  invoiceSettings?: IInvoiceSettings;
  siteConfig?: any;
  orderDetailsBasePath?: string;
  notesData?: Record<string, any[]>; // Batch-fetched notes
  courierHistoryData?: Record<string, FraudCheckResult>; // Batch-fetched courier history
}

// Responsive column visibility: a column can carry a Tailwind class in meta.
// Lower-priority columns are hidden on small screens so the table stays usable.
const getColumnClass = (column: { columnDef: { meta?: unknown } }) =>
  (column.columnDef.meta as { className?: string } | undefined)?.className;

export function OrderDetailsTable({
  data,
  employee,
  total,
  page,
  invoiceSettings,
  siteConfig,
  orderDetailsBasePath = "/admin/order-management",
  notesData,
  courierHistoryData,
  onVisibleOrdersChange,
  ensureCompleteOrders,
  refreshKey,
  selectAllDisabled = false,
  isNavigating = false,
  startNavigation = (navigate) => navigate(),
}: DataTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentLimit = Number(searchParams?.get("limit")) || 10;
  const limitOptions = [
    10, 25, 30, 40, 50, 100, 200, 250, 500, 1000, 2000, 3000, 4000, 5000,
  ].filter((option) => option <= MAX_ORDER_PAGE_SIZE);
  const { query, setQuery } = useOrderQueryStore();
  useEffect(() => {
    if (!shouldUseVirtualized(data.length)) {
      onVisibleOrdersChange?.(data.map((order) => order._id));
    }
  }, [data, onVisibleOrdersChange]);

  // Registry lookups for status labels + bulk-change options (plan §8):
  // resolve() degrades gracefully for unknown/inactive slugs, allowedNext()
  // reads the same effective map the update APIs enforce server-side.
  const { resolve, allowedNext, allStatuses } = useOrderStatuses();
  const can = useCan();
  const canCopy = can(PERMISSIONS.ORDER.COPY_INFORMATION);

  // Local search state for immediate UI updates
  const [localSearchValue, setLocalSearchValue] = useState("");
  const actionLock = useRef(false);
  const [preparingAction, setPreparingAction] = useState(false);
  const [exportOrders, setExportOrders] = useState<OrderDetailsProps[]>([]);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [isSMSDialogOpen, setIsSMSDialogOpen] = useState(false);
  const [selectedStatusForChange, setSelectedStatusForChange] =
    useState<string>("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isSyncingCourier, setIsSyncingCourier] = useState(false);
  const [copiedItems, setCopiedItems] = useState<Set<string>>(new Set());
  // New SSE-based dialog state
  const [isSteadfastDialogOpen, setIsSteadfastDialogOpen] = useState(false);
  const [steadfastDialogOrderIds, setSteadfastDialogOrderIds] = useState<
    string[]
  >([]);
  const [steadfastAccountId, setSteadfastAccountId] = useState<
    string | undefined
  >();
  const [steadfastAccounts, setSteadfastAccounts] = useState<
    Array<{ id: string; account_name: string; account_label?: string }>
  >([]);
  const [selectedBulkAccountId, setSelectedBulkAccountId] =
    useState<string>("");
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(false);
  const [isSendingIVR, setIsSendingIVR] = useState(false);
  const [isUnlinkDialogOpen, setIsUnlinkDialogOpen] = useState(false);
  const [isChangingLimit, startLimitTransition] = React.useTransition();

  const [failedSteadfastOrders, setFailedSteadfastOrders] = useState<
    Array<{ orderId: string; invoiceId: string; error: string }>
  >([]);

  const {
    expandedRowId,
    setExpandedRowId,
    searchValue,
    setSearchValue,
    selectedEmployeeId,
    setSelectedEmployeeId,
    selectedRows,
    setSelectedRows,
  } = useTableStore();
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );
  const tableSummary = React.useMemo(
    () => calculateOrderTableSummary(data),
    [data],
  );

  // Initialize from URL on mount only
  useEffect(() => {
    const urlLimit = searchParams?.get("limit");
    const urlQuery = searchParams?.get("query") || "";
    const newLimit = urlLimit ? Number(urlLimit) : 10;

    setQuery({ limit: newLimit, query: urlQuery });
    setSearchValue(urlQuery);
    setLocalSearchValue(urlQuery); // Initialize local search state
  }, []); // Only run on mount

  // Handle subsequent search param changes (sync all states)
  useEffect(() => {
    const urlQuery = searchParams?.get("query") || "";
    setSearchValue(urlQuery);
    setLocalSearchValue(urlQuery);
    setQuery({ query: urlQuery, limit: Number(searchParams?.get("limit")) || 10 }); // Sync with order query store
  }, [searchParams, setSearchValue, setQuery]);

  // Fetch Steadfast accounts when confirmed tab is active
  useEffect(() => {
    if (query.ref === "confirmed") {
      fetchSteadfastAccounts();
    }
  }, [query.ref]);

  const fetchSteadfastAccounts = async () => {
    setIsLoadingAccounts(true);
    try {
      const response = await getSteadfastAccounts();
      if (response?.data?.accounts) {
        setSteadfastAccounts(response.data.accounts || []);
        // Auto-select first account if available
        if (response.data.accounts.length > 0 && !selectedBulkAccountId) {
          setSelectedBulkAccountId(response.data.accounts[0].id);
        }
      } else {
        setSteadfastAccounts([]);
      }
    } catch (error) {
      console.error("Error fetching Steadfast accounts:", error);
      setSteadfastAccounts([]);
    } finally {
      setIsLoadingAccounts(false);
    }
  };

  // Debounced search: Update URL and store when local search value changes
  const debounceTimer = React.useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const flushSearch = (value?: string) => {
    const q = (value ?? localSearchValue).trim();

    // clear any pending timer
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current as unknown as number);
      debounceTimer.current = null;
    }

    setSearchValue(q);
    const params = new URLSearchParams(window.location.search);
    if (q) {
      params.set("query", q);
    } else {
      params.delete("query");
    }
    params.set("page", "1");
    startNavigation(() => router.replace(`?${params.toString()}`));
  };

  // Replace effect-based debounce with explicit debounce inside input handler.
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current as unknown as number);
        debounceTimer.current = null;
      }
    };
  }, []);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setLocalSearchValue(value); // Update local state immediately for UI responsiveness

    // clear previous timer
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current as unknown as number);
      debounceTimer.current = null;
    }

    // If cleared, flush immediately
    if (!value || value.trim().length === 0) {
      flushSearch("");
      return;
    }

    // Set new debounce
    debounceTimer.current = setTimeout(() => {
      flushSearch(value);
    }, 800);
  };

  // Custom copy handler with visual feedback using utility
  const handleCopyWithFeedback = async (text: string, itemId: string) => {
    await copyWithFeedback(text, itemId, setCopiedItems);
  };

  // CopyButton component with tick feedback
  const CopyButton = React.useCallback(({
    text,
    itemId,
    size = 15,
    className = "cursor-pointer",
  }: {
    text: string;
    itemId: string;
    size?: number;
    className?: string;
  }) => {
    const isCopied = copiedItems.has(itemId);
    if (!canCopy) return null;

    return (
      <div
        className={`${className} ${isCopied ? "text-green-600" : ""}`}
        onClick={() => handleCopyWithFeedback(text, itemId)}
      >
        {isCopied ? (
          <Check
            size={size}
            className="animate-in fade-in-0 zoom-in-95 duration-200"
          />
        ) : (
          <Copy size={size} />
        )}
      </div>
    );
  }, [copiedItems, canCopy]);

  // Print and Export re-read every selected order first (offscreen rows only
  // have summary data). For a large selection that takes a while, so show
  // progress in a toast — the old status line sat below the table, unseen.
  const loadCompleteSelection = async (selection: OrderDetailsProps[]) => {
    if (!ensureCompleteOrders) return selection;
    const toastId = toast.loading(
      `Loading ${selection.length} selected orders…`,
    );
    try {
      return await ensureCompleteOrders(selection, (loaded, total) =>
        toast.loading(`Loading selected orders… ${loaded} / ${total}`, {
          id: toastId,
        }),
      );
    } finally {
      toast.dismiss(toastId);
    }
  };

  // Print Selected Functionality
  const handlePrintSelected = async () => {
    if (actionLock.current) return;
    const selection = selectedRows;
    if (selectedRows.length === 0) {
      toast.error("No rows selected!");
      return;
    }

    if (!invoiceSettings) {
      toast.error("Invoice settings not available!");
      return;
    }

    actionLock.current = true;
    setPreparingAction(true);
    try {
      const selectedRows = await loadCompleteSelection(selection);
      if (selectedRows.some((order) => order.details_pending)) throw new Error("Order details are still loading");
      // Update print status in database first
      const orderIds = selectedRows.map((row) => row._id);

      const updateResponse = await fetch("/api/admin/orders/print-status", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderIds,
          is_printed: true,
        }),
      });

      if (!updateResponse.ok) {
        const errorData = await updateResponse.json();
        toast.error(errorData.message || "Failed to update print status");
        return;
      }

      // Proceed with printing after successful database update
      const invoiceNotesMap = await getLastInvoiceNotesByInvoiceIds(
        selectedRows.map((row) => row.invoice_id || ""),
      );

      if (selectedRows.length === 1) {
        // Single order - use normal invoice printing
        const order = selectedRows[0];
        const orderNotes = invoiceNotesMap[order.invoice_id || ""];
        const invoiceData: IPrintInvoiceData = {
          orderNumber: order.invoice_id || "N/A",
          invoiceNumber: order.invoice_id || "N/A",
          orderDate: order.createdAt
            ? typeof order.createdAt === "string"
              ? order.createdAt
              : order.createdAt.toString()
            : new Date().toISOString(),
          customer: {
            name: order.customer?.name || "N/A",
            phone: order.customer?.phone || "N/A",
            email: order.customer?.email || undefined,
            address: order.shipping_address || "N/A",
            district: order.district || undefined,
          },
          items:
            order.items?.map((item) => {
              const variant = item.product_variant_id;
              const product = variant?.product_id;
              const unitPrice =
                item?.unit_price ||
                variant?.special_price ||
                variant?.regular_price ||
                0;
              const quantity = item.quantity || 1;

              return {
                name: product?.title || "Product",
                sku: variant?.SKU || "N/A",
                quantity: quantity,
                unitPrice: parseFloat(unitPrice.toString()),
                total: parseFloat((unitPrice * quantity).toString()),
                attributes:
                  (item as any).attributes &&
                  (item as any).attributes.length > 0
                    ? (item as any).attributes
                    : undefined,
              };
            }) || [],
          subtotal: parseFloat((order.subtotal || 0).toString()),
          shippingCharge: parseFloat((order.shipping_charge || 0).toString()),
          discount: parseFloat(
            (
              (order.discount_amount || 0) + (order.coupon_discount_amount || 0)
            ).toString(),
          ),
          total: parseFloat((order.grand_total || 0).toString()),
          dueAmount: parseFloat((order.due_amount || 0).toString()),
          packagingNote: orderNotes?.packagingNote || "",
          courierNote: orderNotes?.courierNote || undefined,
          paymentMethod:
            order.payment_gateway?.title ||
            order.payment_gateway?.type ||
            "COD",
          paymentStatus: order.payment_status || "Pending",
          paid: parseFloat((order.paid_amount || 0).toString()),
          orderNote: (order as any).customer_note || undefined,
          staffNote: order.staff_note?.content || undefined,
          courierName: (order as any).courier_name || "Standard Delivery",
          // Courier tracking information
          courier: order.courier || undefined,
          courierInvId: (order as any).courier_inv_id || undefined,
          steadfastConsignmentId:
            (order as any).steadfast_consignment_id || undefined,
          steadfastTrackingCode:
            (order as any).steadfast_tracking_code || undefined,
          pathaoConsignmentId: (order as any).pathao_consignment_id || undefined,
          siteConfig: siteConfig
            ? {
                customer_support_number: siteConfig.customer_support_number,
                whatsapp_number: siteConfig.whatsapp_number,
                office_address: siteConfig.office_address,
              }
            : undefined,
        };

        printInvoice(invoiceData, invoiceSettings, "invoice");
        toast.success("Order invoice printed and marked as printed!");
      } else {
        // Multiple orders - use multi-page printing with invoice templates
        const multiPageInvoiceData = selectedRows.map((order) => {
          const orderNotes = invoiceNotesMap[order.invoice_id || ""];
          return {
              orderNumber: order.invoice_id || "N/A",
              invoiceNumber: order.invoice_id || "N/A",
              orderDate: order.createdAt
                ? typeof order.createdAt === "string"
                  ? order.createdAt
                  : order.createdAt.toString()
                : new Date().toISOString(),
              customer: {
                name: order.customer?.name || "N/A",
                phone: order.customer?.phone || "N/A",
                email: order.customer?.email || undefined,
                address: order.shipping_address || "N/A",
                district: order.district || undefined,
                thana: order.thana || undefined,
              },
              items:
                order.items?.map((item) => {
                  const variant = item.product_variant_id;
                  const product = variant?.product_id;
                  const unitPrice =
                    item?.unit_price ||
                    variant?.special_price ||
                    variant?.regular_price ||
                    0;
                  const quantity = item.quantity || 1;

                  return {
                    name: product?.title || "Product",
                    sku: variant?.SKU || "N/A",
                    quantity: quantity,
                    unitPrice: parseFloat(unitPrice.toString()),
                    total: parseFloat((unitPrice * quantity).toString()),
                    attributes:
                      (item as any).attributes &&
                      (item as any).attributes.length > 0
                        ? (item as any).attributes
                        : undefined,
                  };
                }) || [],
              subtotal: parseFloat((order.subtotal || 0).toString()),
              shippingCharge: parseFloat(
                (order.shipping_charge || 0).toString(),
              ),
              discount: parseFloat(
                (
                  (order.discount_amount || 0) +
                  (order.coupon_discount_amount || 0)
                ).toString(),
              ),
              total: parseFloat((order.grand_total || 0).toString()),
              dueAmount: parseFloat((order.due_amount || 0).toString()),
              packagingNote: orderNotes?.packagingNote || "",
              courierNote: orderNotes?.courierNote || undefined,
              paymentMethod:
                order.payment_gateway?.title ||
                order.payment_gateway?.type ||
                "COD",
              paymentStatus: order.payment_status || "Pending",
              paid: parseFloat((order.paid_amount || 0).toString()),
              orderNote: (order as any).customer_note || undefined,
              staffNote: order.staff_note?.content || undefined,
              courierName: (order as any).courier_name || "Standard Delivery",
              // Courier tracking information
              courier: order.courier || undefined,
              courierInvId: (order as any).courier_inv_id || undefined,
              steadfastConsignmentId:
                (order as any).steadfast_consignment_id || undefined,
              steadfastTrackingCode:
                (order as any).steadfast_tracking_code || undefined,
              pathaoConsignmentId: (order as any).pathao_consignment_id || undefined,
              siteConfig: siteConfig
                ? {
                    customer_support_number: siteConfig.customer_support_number,
                    whatsapp_number: siteConfig.whatsapp_number,
                    office_address: siteConfig.office_address,
                  }
                : undefined,
            };
        });

        // Use the first order data as base and pass all orders for multi-page
        const baseInvoiceData = multiPageInvoiceData[0];
        (baseInvoiceData as any).multiPageOrders = multiPageInvoiceData;
        (baseInvoiceData as any).isMultiPage = true;

        printInvoice(
          baseInvoiceData as IPrintInvoiceData,
          invoiceSettings,
          "invoice",
        );
        toast.success(
          `${selectedRows.length} orders printed and marked as printed!`,
        );
      }

      // Refresh the page to show updated print status
      router.refresh();
    } catch (error) {
      console.error("Error printing invoices:", error);
      toast.error("Failed to load complete orders, print invoices or update print status");
    } finally {
      actionLock.current = false;
      setPreparingAction(false);
    }
  };

  // Export Selected Functionality
  const handleExportSelected = async () => {
    if (actionLock.current) return;
    if (selectedRows.length === 0) { toast.error("No rows selected!"); return; }
    actionLock.current = true;
    setPreparingAction(true);
    const selection = selectedRows;
    try {
      const complete = await loadCompleteSelection(selection);
      if (complete.some((order) => order.details_pending)) throw new Error("Order details are still loading");
      setExportOrders(complete);
      setIsExportDialogOpen(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load complete orders for export");
    } finally {
      actionLock.current = false;
      setPreparingAction(false);
    }
  };

  // Send SMS Functionality
  const handleSendSMS = () => {
    if (selectedRows.length === 0) {
      toast.error("No rows selected!");
      return;
    }
    setIsSMSDialogOpen(true);
  };

  // IVR Call Functionality
  const handleIVRCall = async () => {
    if (selectedRows.length === 0) {
      toast.error("No orders selected!");
      return;
    }

    setIsSendingIVR(true);
    try {
      const response = await fetch("/api/admin/ivr/send-call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_ids: Array.from(selectedRows).map(
            (row: any) => row._id || row.id,
          ),
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success(
          `IVR calls initiated: ${result.succeeded} succeeded, ${result.failed} failed`,
        );
        if (result.succeeded > 0) {
          setSelectedRows([]);
        }
      } else {
        toast.error(result.error?.message || "Failed to send IVR calls");
      }
    } catch (error) {
      console.error("Error sending IVR calls:", error);
      toast.error("Failed to send IVR calls");
    } finally {
      setIsSendingIVR(false);
    }
  };

  // Print Barcode Functionality
  const handlePrintBarcode = () => {
    if (selectedRows.length === 0) {
      toast.error("No orders selected!");
      return;
    }

    // Create print window
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Popup blocked! Please allow popups for this site.");
      return;
    }

    // Load JsBarcode dynamically if not available
    const loadJsBarcode = (): Promise<void> => {
      return new Promise((resolve, reject) => {
        if (typeof (printWindow as any).JsBarcode !== "undefined") {
          resolve();
          return;
        }

        const script = printWindow.document.createElement("script");
        script.src =
          "https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js";
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Failed to load JsBarcode"));
        printWindow.document.head.appendChild(script);
      });
    };

    // Generate print content
    const generatePrintContent = () => {
      let printContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <title>Print Order Barcodes</title>
            <style>
              @media print {
                @page { 
                  size: A4;
                  margin: 0; 
                }
                body { margin: 0; padding: 0; }
                .page-break { page-break-before: always; }
              }
              body {
                font-family: Arial, sans-serif;
                padding: 0;
                margin: 0;
                line-height: 1.4;
              }
              .order-container {
                width: 100%;
                height: 100vh;
                padding: 40px 40px 20px 40px;
                margin: 0;
                display: flex;
                flex-direction: column;
                justify-content: flex-start;
                align-items: center;
                text-align: center;
                box-sizing: border-box;
              }
              .barcode-section {
                margin-bottom: 25px;
                margin-top: 10px;
              }
              .invoice-title {
                font-size: 24px;
                font-weight: bold;
                margin-bottom: 20px;
                color: #000;
                letter-spacing: 1px;
              }
              .barcode-canvas {
                margin: 15px 0;
              }
              .customer-info {
                margin-top: 20px;
                font-size: 16px;
                line-height: 1.4;
                max-width: 500px;
              }
              .customer-name {
                font-size: 20px;
                font-weight: bold;
                margin-bottom: 8px;
                color: #000;
              }
              .customer-phone {
                font-size: 18px;
                font-weight: 600;
                margin-bottom: 8px;
                color: #000;
              }
              .customer-address {
                font-size: 16px;
                margin-bottom: 10px;
                max-width: 500px;
                word-wrap: break-word;
                line-height: 1.3;
                color: #000;
              }
              .steadfast-id {
                font-size: 16px;
                font-weight: bold;
                color: #0066cc;
                margin-top: 10px;
              }
            </style>
            <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>
          </head>
          <body>
      `;

      selectedRows.forEach((order, index) => {
        const isFirstPage = index === 0;
        printContent += `
          <div class="order-container ${!isFirstPage ? "page-break" : ""}">
            <div class="barcode-section">
              <div class="invoice-title">Invoice: ${order.invoice_id}</div>
              <canvas id="barcode-${order._id}" class="barcode-canvas"></canvas>
            </div>
            
            <div class="customer-info">
              ${
                order.customer?.name
                  ? `<div class="customer-name">${order.customer.name}</div>`
                  : ""
              }
              ${
                order.customer?.phone
                  ? `<div class="customer-phone">${order.customer.phone}</div>`
                  : ""
              }
              ${
                order.shipping_address
                  ? `<div class="customer-address">${order.shipping_address}</div>`
                  : ""
              }
            </div>
          </div>
        `;
      });

      printContent += `
          <script>
            window.onload = function() {
              // Generate barcodes after page loads
              ${selectedRows
                .map(
                  (order) => `
                try {
                  const canvas${order._id.replace(
                    /[^a-zA-Z0-9]/g,
                    "",
                  )} = document.getElementById('barcode-${order._id}');
                  if (canvas${order._id.replace(
                    /[^a-zA-Z0-9]/g,
                    "",
                  )} && window.JsBarcode) {
                    window.JsBarcode(canvas${order._id.replace(
                      /[^a-zA-Z0-9]/g,
                      "",
                    )}, '${order.invoice_id}', {
                      format: 'CODE128',
                      width: 3,
                      height: 80,
                      displayValue: true,
                      fontSize: 16,
                      textMargin: 8,
                      background: '#ffffff',
                      lineColor: '#000000'
                    });
                  }
                } catch (error) {
                  console.error('Error generating barcode for ${
                    order.invoice_id
                  }:', error);
                }
              `,
                )
                .join("\n")}
              
              // Auto print after a short delay
              setTimeout(function() {
                window.print();
              }, 1000);
            };
          </script>
        </body>
      </html>
      `;

      return printContent;
    };

    // Write content and close
    const content = generatePrintContent();
    printWindow.document.write(content);
    printWindow.document.close();

    // Handle print completion
    printWindow.onafterprint = () => {
      printWindow.close();
    };

    // Fallback in case onafterprint doesn't fire
    setTimeout(() => {
      if (!printWindow.closed) {
        printWindow.close();
      }
    }, 10000);
  };

  // Bulk Status Change Functionality
  const handleBulkStatusChange = async () => {
    if (selectedRows.length === 0) {
      toast.error("Please select at least one order to change status");
      return;
    }

    if (!selectedStatusForChange) {
      toast.error("Please select a status to change to");
      return;
    }

    try {
      setIsUpdatingStatus(true);

      // Extract order IDs from selected row objects
      const orderIds = selectedRows.map((order) => order._id);

      const response = await fetch("/api/admin/orders/bulk-status-update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderIds: orderIds,
          newStatus: selectedStatusForChange,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update order statuses");
      }

      // Get updated count with fallback
      const updatedCount = result.data?.updatedCount || selectedRows.length;
      const newStatusLabel = resolve(selectedStatusForChange).label;

      // Build detailed success message
      let successMsg = `Successfully updated ${updatedCount} order(s) to ${newStatusLabel}`;

      if (result.data?.smsNotifications) {
        const sms = result.data.smsNotifications;
        successMsg += `. 📱 SMS: ${sms.successful}/${sms.total} sent`;
      }

      if (result.data?.stockReduction) {
        const stock = result.data.stockReduction;
        successMsg += `. 📦 Stock reduced for ${stock.successful} variants`;
      }

      toast.success(successMsg);

      // Reset selection and status
      setSelectedRows([]);
      setSelectedStatusForChange("");

      // Refresh the page to show updated data
      router.refresh();
    } catch (error) {
      console.error("Error updating order statuses:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update order statuses",
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Bulk courier status sync: re-read each selected order's live status from
  // Pathao/Steadfast and apply missed webhook transitions.
  const handleSyncCourierStatus = async () => {
    if (selectedRows.length === 0) {
      toast.error("Please select at least one order to sync");
      return;
    }

    try {
      setIsSyncingCourier(true);

      // Each request stays small: a large selection taking too long gets cut
      // off by the proxy, which answers with an HTML error page instead of JSON.
      const COURIER_SYNC_BATCH_SIZE = 20;
      const ids = selectedRows.map((order) => order._id);

      const results: Array<{
        invoiceId: string;
        courierStatus?: string;
        courierChanged?: boolean;
        previousOrderStatus?: string;
        newOrderStatus?: string;
        skipped?: string;
        error?: string;
      }> = [];
      const batchErrors: string[] = [];

      for (let start = 0; start < ids.length; start += COURIER_SYNC_BATCH_SIZE) {
        const batch = ids.slice(start, start + COURIER_SYNC_BATCH_SIZE);
        try {
          const response = await fetch("/api/admin/orders/courier-sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              order_ids: batch,
              // Full mode: applies the courier status the same way the webhook
              // does, so a final status (delivered, cancelled, returned) moves
              // the order stage and money when the webhook event was missed.
              mode: "full",
            }),
          });

          const text = await response.text();
          let body: any = null;
          try {
            body = text ? JSON.parse(text) : null;
          } catch {
            body = null;
          }

          // The API answers with sendResponse(), which sets `status`, not `success`
          if (!response.ok || !body?.status) {
            batchErrors.push(
              body?.message ||
                `Server responded ${response.status} (request timed out or failed)`
            );
            continue;
          }
          results.push(...(body.data?.results || []));
        } catch (error) {
          batchErrors.push(
            error instanceof Error ? error.message : "Network error"
          );
        }
      }

      // A courier-status change counts even when the order stage stays put
      // (status_only mode), so the list refreshes and the result is not "no changes".
      const updated = results.filter((r) => r.newOrderStatus || r.courierChanged);
      const failed = results.filter((r) => r.error);
      const failedCount = failed.length + batchErrors.length;
      const firstError = failed[0]?.error || batchErrors[0];
      const skippedCount = results.filter((r) => r.skipped).length;

      if (updated.length > 0) {
        const detail = updated
          .slice(0, 5)
          .map(
            (r) =>
              r.newOrderStatus
                ? `${r.invoiceId}: ${r.previousOrderStatus} → ${r.newOrderStatus}`
                : `${r.invoiceId}: courier → ${r.courierStatus}`
          )
          .join("\n");
        const extra =
          updated.length > 5 ? `\n...and ${updated.length - 5} more` : "";
        toast.success(
          `Synced ${updated.length} order(s) with the courier:\n${detail}${extra}`,
          { duration: 8000 }
        );
      } else if (failedCount === 0) {
        // Say why nothing moved: the first skip reason (e.g. no booking account,
        // order not in an active stage) is more useful than a generic message.
        const firstSkip = results.find((r) => r.skipped)?.skipped;
        toast.info(
          `No changes found — ${skippedCount} order(s) not moved` +
            (firstSkip ? `: ${firstSkip}` : ""),
          { duration: 8000 }
        );
      }

      if (failedCount > 0) {
        toast.error(
          `${failedCount} order(s) failed to sync: ${firstError}`,
          { duration: 6000 }
        );
      }

      if (updated.length > 0) {
        setSelectedRows([]);
        router.refresh();
      }
    } catch (error) {
      console.error("Error syncing courier status:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to sync courier status"
      );
    } finally {
      setIsSyncingCourier(false);
    }
  };

  // Bulk Send to Steadfast Functionality (Using SSE streaming)
  const handleBulkSendToSteadfast = async () => {
    if (selectedRows.length === 0) {
      toast.error("Please select at least one order");
      return;
    }

    // Filter only confirmed orders from selected rows
    const confirmedOrders = selectedRows.filter(
      (order) => order.order_status === "confirmed",
    );

    if (confirmedOrders.length === 0) {
      toast.error(
        "No confirmed orders selected. Only confirmed orders can be sent to Steadfast.",
      );
      return;
    }

    // Check for orders already sent to Steadfast
    const alreadySentOrders = confirmedOrders.filter(
      (order) => (order as any).steadfast_consignment_id,
    );

    if (alreadySentOrders.length > 0) {
      toast.warning(
        `${alreadySentOrders.length} order(s) already sent to Steadfast and will be skipped.`,
      );
    }

    if (confirmedOrders.length !== selectedRows.length) {
      toast.warning(
        `Only ${confirmedOrders.length} out of ${selectedRows.length} selected orders are confirmed.`,
      );
    }

    // Validate account selection if accounts exist
    if (steadfastAccounts?.length > 0 && !selectedBulkAccountId) {
      toast.error("Please select a Steadfast account");
      return;
    }

    // Validate order count (max 500 for Steadfast bulk API)
    if (confirmedOrders.length > 500) {
      toast.error("Maximum 500 orders allowed per bulk send to Steadfast");
      return;
    }

    // Extract order IDs from confirmed orders
    const orderIds = confirmedOrders.map((order) => order._id);

    // Open the progress dialog with streaming
    setSteadfastDialogOrderIds(orderIds);
    setSteadfastAccountId(selectedBulkAccountId || undefined);
    setIsSteadfastDialogOpen(true);
  };

  // Handle completion of Steadfast bulk operation
  const handleSteadfastComplete = useCallback(
    (results: any) => {
      // Store failed orders for export
      if (results.details?.failed?.length > 0) {
        setFailedSteadfastOrders(results.details.failed);
      }

      // Show summary toast with full details
      const toastParts: string[] = [];

      if (results.success > 0) {
        toastParts.push(`✅ ${results.success} sent`);
      }
      if (results.failed > 0) {
        toastParts.push(`❌ ${results.failed} failed`);
      }
      if (results.skipped > 0) {
        toastParts.push(`⏭️ ${results.skipped} skipped`);
      }

      // Determine overall status for toast type
      if (
        results.success > 0 &&
        results.failed === 0 &&
        results.skipped === 0
      ) {
        toast.success(
          `All orders sent successfully! (${toastParts.join(", ")})`,
        );
      } else if (
        results.success > 0 &&
        (results.failed > 0 || results.skipped > 0)
      ) {
        toast.warning(`Completed: ${toastParts.join(", ")}`);
      } else if (results.failed > 0) {
        toast.error(`Failed: ${toastParts.join(", ")}`);
      } else {
        toast.info(`Completed: ${toastParts.join(", ")}`);
      }

      // Note: Don't refresh here - let user close modal manually first
    },
    [router],
  );

  // Export failed Steadfast orders
  // Re-run the Steadfast send for only the orders that failed last time.
  // The server skips anything already sent, so this is safe to repeat.
  const handleRetryFailedSteadfast = () => {
    const ids = failedSteadfastOrders.map((f) => f.orderId).filter(Boolean);
    if (ids.length === 0) return;
    setFailedSteadfastOrders([]);
    setSteadfastDialogOrderIds(ids);
    setIsSteadfastDialogOpen(true);
  };

  const handleExportFailedSteadfast = () => {
    if (failedSteadfastOrders.length === 0) {
      toast.error("No failed orders to export");
      return;
    }

    // Create CSV content
    const headers = ["Invoice ID", "Order ID", "Error"];
    const rows = failedSteadfastOrders.map((f) => [
      f.invoiceId,
      f.orderId,
      f.error,
    ]);

    let csvContent = headers.join(",") + "\n";
    csvContent += rows.map((row) => row.join(",")).join("\n");

    // Create download link
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `steadfast-failed-${new Date().toISOString().slice(0, 10)}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success(`Exported ${failedSteadfastOrders.length} failed orders`);
  };

  // Get available status options based on current tab and selected orders
  const getAvailableStatusOptions = () => {
    if (query.ref === "all") {
      return []; // Don't show status change when viewing all orders
    }

    // Get the current status from the current tab/ref
    const currentStatus = query.ref;

    // Only real statuses drive bulk options — skip the hold_follow_up
    // pseudo-tab view (it is a follow-up-date filter, not a status).
    if (!allStatuses.some((s) => s.slug === currentStatus)) {
      return [];
    }

    // Allowed transitions from the registry's effective map — the same map
    // the bulk-status-update API validates against server-side (plan §8).
    const allowedStatuses = allowedNext(currentStatus);

    // Convert to options format — only statuses the user may set (same
    // per-status rule as order details; the bulk API enforces it too).
    return allowedStatuses
      .filter((status) => can(permissionForStatusChange(status)))
      .map((status) => ({
        label: resolve(status).label,
        value: status,
      }));
  };

  const statusOptions = getAvailableStatusOptions();

  // ═══ UNLINK FROM COURIER ═══
  // Offered on the in_courier tab (and whenever in_courier orders are picked
  // from another view). Only orders still acting as in_courier are eligible —
  // the dialog and the API both re-check, so a mixed selection is safe.
  const selectedInCourierOrders = React.useMemo(
    () =>
      selectedRows.filter(
        (order) => resolve(order.order_status).actsAs === "in_courier",
      ),
    [selectedRows, resolve],
  );
  const showUnlinkAction =
    query.ref === "in_courier" || selectedInCourierOrders.length > 0;

  const handleUnlinkFromCourier = () => {
    if (selectedInCourierOrders.length === 0) {
      toast.error("Select at least one order that is currently in courier");
      return;
    }
    setIsUnlinkDialogOpen(true);
  };

  // Debug: Log data received by OrderDetailsTable
  useEffect(() => {
    if (data && data.length > 0) {
      const bumpOrder = data.find((order) => order.invoice_id === "240679");
      console.log("🔍 OrderDetailsTable received data:", {
        totalOrders: data.length,
        bumpOrder240679: bumpOrder
          ? {
              invoice_id: bumpOrder.invoice_id,
              is_bump_order: bumpOrder.is_bump_order,
              parent_order_id: bumpOrder.parent_order_id,
              parent_order_id_type: typeof bumpOrder.parent_order_id,
              parent_order: bumpOrder.parent_order,
            }
          : "Not found in data",
        first3Orders: data.slice(0, 3).map((order) => ({
          invoice_id: order.invoice_id,
          is_bump_order: order.is_bump_order,
          parent_order_id: order.parent_order_id,
        })),
      });
    }
  }, [data]);

  const columns = React.useMemo<ColumnDef<OrderDetailsProps>[]>(() => [
    {
      accessorKey: "sl",
      header: "SL",
      cell: ({ row }) => row.index + 1,
      enableSorting: false,
      enableHiding: false,
      size: 50,
    },
    {
      accessorKey: "status",
      size: 180,
      header: "Status",
      cell: ({ row }) => {
        return (
          <>
            {resolve(row.original.order_status).label}
            {expandedRowId === row.original._id ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setExpandedRowId(
                    expandedRowId === row.original._id
                      ? null
                      : row.original._id,
                  )
                }
              >
                <Minus />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className="cursor-pointer"
                onClick={() => setExpandedRowId(row.original._id)}
              >
                <Plus />
              </Button>
            )}
          </>
        );
      },
    },
    {
      id: "select",
      size: 110,
      header: ({ table }) => (
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          className="cursor-pointer border-primary disabled:cursor-not-allowed disabled:opacity-50"
          disabled={selectAllDisabled}
          title={
            selectAllDisabled
              ? "Available once every order on this page has loaded"
              : undefined
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label="Select row"
            className="cursor-pointer  border-primary"
          />
          {row.original.details_pending ? <span className="text-xs text-gray-500">Loading…</span> : <CopyButton
            text={`
${row.original.customer?.name || ""} 
${row.original.shipping_address || ""} 
${row.original.customer?.phone || ""} 
-------------------------------------
${row.original.items
  .map((item) => {
    const variant = item.product_variant_id;
    const product = variant?.product_id;

    return `${item.quantity} x ${product?.title || ""} ${
      variant?.SKU ? `(SKU: ${variant.SKU})` : ""
    } — ${variant?.special_price ?? variant?.regular_price}Tk - Stock: ${
      variant?.stock ?? "N/A"
    } Unit`;
  })
  .join("\n")}
-------------------------------------
Shipping: ${row.original.shipping_charge ?? "N/A"}
Total: ${row.original.subtotal}
Paid: ${row.original.paid_amount}
Due: ${row.original.due_amount}
`}
            itemId={`select-${row.original._id}`}
            size={15}
          />}
          {row.original.order_status === "in_courier" ? (
            <TableToolTip
              trigger={<Truck className="cursor-pointer" size={15} />}
              value={`Courier mark`}
            />
          ) : (
            <></>
          )}
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "note",
      meta: { className: "hidden md:table-cell" },
      size: 90,
      header: "Note",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <VisibleOrderNote id={row.original._id} refreshKey={refreshKey} />
          <div className="flex-shrink-0 relative">
            {row.original?.is_printed ? (
              <div className="relative group inline-block">
                <Printer className="h-4 w-4 text-primary fill-accent-foreground cursor-pointer" />
                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-1 px-3 py-2 text-xs text-white bg-gray-800 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                  <div className="text-center">
                    <div className="font-semibold text-green-400">Printed</div>
                    {row.original?.printed_at && (
                      <div className="text-gray-200 mt-1">
                        <div>
                          📅{" "}
                          {new Date(
                            row.original.printed_at,
                          ).toLocaleDateString()}
                        </div>
                        <div>
                          🕒{" "}
                          {new Date(
                            row.original.printed_at,
                          ).toLocaleTimeString()}
                        </div>
                      </div>
                    )}
                    {row.original?.printed_by && (
                      <div className="text-blue-300 mt-1">
                        👤 By:{" "}
                        {typeof row.original.printed_by === "object"
                          ? (row.original.printed_by as any)?.name || "Admin"
                          : "Admin"}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative group inline-block">
                <Printer className="h-4 w-4 text-gray-400 cursor-pointer" />
                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-1 px-2 py-1 text-xs text-white bg-gray-800 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                  Not Printed
                </div>
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "invoiceId",
      size: 240,
      header: "Invoice ID",
      cell: ({ row }) => (
        <div className="flex flex-col text-wrap gap-1 max-w-60">
          <Link
            href={`${orderDetailsBasePath}/${row.original._id}`}
            className="text-primary hover:underline"
          >
            {row.original.invoice_id}
          </Link>
          <div className="flex-1">
            {row.original.details_pending && <span role="status" className="text-xs text-gray-500">Loading products…</span>}
            {row.original.items.map((item, index) => {
              const variant = item.product_variant_id;
              const product = variant?.product_id;
              const attributes = (item as any).attributes;

              return (
                <div key={index} className="text-sm">
                  <div>
                    {item.quantity} x {product?.title}{" "}
                    {variant?.SKU ? `(SKU: ${variant.SKU})` : ""} —{" "}
                    {variant?.special_price ?? variant?.regular_price}Tk -
                    Stock: {variant?.stock} Unit{" "}
                    {attributes && attributes.length > 0 && (
                      <span className="text-xs text-orange-600 mt-0.5">
                        -{" "}
                        {attributes
                          .map((attr: any) => attr.item_name)
                          .join(", ")}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "nameAndNumber",
      size: 320,
      header: "Name & Number",
      cell: ({ row }) => {
        const completedOrders = row.original.customer?.completed_orders || 0;
        const cancelledOrders = row.original.customer?.cancelled_orders || 0;
        const customerLevel = getCustomerLevel(
          completedOrders,
          cancelledOrders,
        );
        const levelIcon = getCustomerLevelIcon(customerLevel);
        const levelTitle = getCustomerLevelTitle(customerLevel);
        const levelBadgeClass = getCustomerLevelBadgeClass(customerLevel);

        return (
          <div className="flex flex-col gap-1 max-w-60">
            {/* Customer Level Badge */}
            <div className="mb-1">
              <Badge
                variant="outline"
                className={`text-xs px-2 py-1 border ${levelBadgeClass}`}
              >
                {levelIcon} {levelTitle}
              </Badge>
            </div>
            <div className="grid grid-cols-[1fr_auto] pr-2.5 gap-2">
              {" "}
              <Link
                href={`${orderDetailsBasePath}/${row.original._id}`}
                className="text-primary hover:underline truncate"
              >
                {row.original.customer?.name}
              </Link>
              <CopyButton
                text={row.original.customer?.name || ""}
                itemId={`name-${row.original._id}`}
                size={15}
              />
            </div>

            <div className="">
              <div className="flex items-center rounded-lg justify-between border w-auto px-2">
                <span className="font-semibold text-base mr-1 py-1 text-[#333333]">
                  {row.original.customer?.phone}
                </span>
                <div className="flex gap-2 items-center">
                  <Link
                    href={`https://wa.me/${row.original.customer?.phone}`}
                    className="bg-[#075E54] p-1 rounded cursor-pointer"
                  >
                    <FaWhatsapp size={12} color="#fff" />
                  </Link>
                  <Link
                    href={`tel:${row.original?.customer?.phone}`}
                    className="bg-[#2590d3] p-1 rounded cursor-pointer"
                  >
                    <FaPhone size={12} color="#fff" />
                  </Link>
                  <div className="bg-[#007bff] p-1 rounded cursor-pointer">
                    <CopyButton
                      text={row.original.customer?.phone || ""}
                      itemId={`phone-${row.original._id}`}
                      size={12}
                      className="text-white cursor-pointer"
                    />
                  </div>
                </div>
              </div>
              {row?.original.order_source?.name ? (
                <div className="flex gap-2 mt-1">
                  <strong>Source:</strong>{" "}
                  {row?.original.order_source?.name ?? ""}
                </div>
              ) : (
                ""
              )}

              <div className="mt-1">
                <FacebookTrackingBadge
                  tracking={row.original.facebook_tracking}
                  showDetails={true}
                />
              </div>

              {/* Cross-Sell Badge */}
              <div className="mt-1">
                <CrossSellBadge
                  hasAdditionalProducts={row.original.has_additional_products}
                  saleType={row.original.sale_type}
                  additionalProductsAmount={
                    row.original.additional_products_amount
                  }
                />
              </div>

              {/* Bump Order Badge */}
              <div className="mt-1">
                <BumpOrderBadge
                  isBumpOrder={row.original.is_bump_order}
                  parentOrderId={row.original.parent_order_id}
                  parentOrderInvoiceId={row.original.parent_order?.invoice_id}
                />
              </div>

              {/* 🎁 Spin & Win Badge */}
              <div className="mt-1">
                <SpinWinBadge
                  hasSpinReward={row.original.has_spin_reward}
                  rewardType={row.original.spin_reward?.reward_type}
                  rewardLabel={row.original.spin_reward?.reward_label}
                  rewardCode={row.original.spin_reward?.reward_code}
                  campaignName={row.original.spin_reward?.campaign_name}
                  discountAmount={row.original.spin_reward?.discount_amount}
                />
              </div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "progress",
      size: 150,
      header: "Progress",
      cell: ({ row }) => {
        const createdAt = new Date(row.original.createdAt);
        const updatedAt = new Date(row.original.updatedAt);
        const now = new Date();

        // Calculate time since last update
        const timeSinceUpdate = now.getTime() - updatedAt.getTime();
        const hoursSinceUpdate = timeSinceUpdate / (1000 * 60 * 60);

        // Check if order has been updated (status changed)
        const hasBeenUpdated = updatedAt.getTime() > createdAt.getTime();

        let status = "need-action";
        let bgColor = "bg-orange-100 text-orange-800";
        let label = "Need Action";

        if (hasBeenUpdated) {
          if (hoursSinceUpdate > 10) {
            status = "poor";
            bgColor = "bg-red-100 text-red-800";
            label = "Poor";
          } else {
            status = "normal";
            bgColor = "bg-green-100 text-green-800";
            label = "Normal";
          }
        }

        return (
          <div className="flex flex-col gap-1">
            <span
              className={`px-2 py-1 rounded text-xs font-medium ${bgColor}`}
            >
              {label}
            </span>
            <span className="text-xs text-gray-500">
              {hasBeenUpdated
                ? `${Math.floor(hoursSinceUpdate)}h since update`
                : "No updates yet"}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "date",
      size: 180,
      header: "Date",
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <Link
            href={`${orderDetailsBasePath}/${row.original._id}`}
            className="text-primary hover:underline"
          >
            <strong>C:</strong> {formatDate(row.original.createdAt)}
            <br />
            {row.original.confirmed_at && (
              <>
                <strong>Conf:</strong>{" "}
                {formatDate(new Date(row.original.confirmed_at))}
                <br />
              </>
            )}
            <strong>U:</strong> {formatDate(row.original.updatedAt)}
            <br />
            <strong>By:</strong>{" "}
            {row.original?.last_updated_by?.name
              ? row.original?.last_updated_by?.name
              : "N/A"}
          </Link>
        </div>
      ),
    },
    {
      accessorKey: "address",
      meta: { className: "hidden lg:table-cell" },
      size: 240,
      header: "Address",
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <Link
            href={`${orderDetailsBasePath}/${row.original._id}`}
            className="text-[#333333] hover:underline"
          >
            <div className="flex-1 max-w-[300px]  text-wrap">
              {row.original.shipping_address}
            </div>
          </Link>
          <CopyButton
            text={row.original.shipping_address}
            itemId={`address-${row.original._id}`}
            size={15}
          />
        </div>
      ),
    },
    {
      accessorKey: "courier",
      meta: { className: "hidden xl:table-cell" },
      size: 280,
      header: "Courier",
      cell: ({ row }) => {
        const phone =
          row.original.customer?.phone?.trim() ||
          row.original.customer?.alternative_phone?.trim() ||
          row.original.phone?.trim();
        return (
          <div className="flex flex-col gap-2 min-w-0 w-full">
            {/* Courier History - Pre-fetched batch data passed from parent */}
            <CourierHistoryDisplay
              fresh
              refreshKey={refreshKey}
              phone={phone}
              historyData={courierHistoryData?.[phone || ""] || null}
            />

            {/* Steadfast Information */}
            {row.original.courier === "steadfast" && (
              <div className="border-t pt-2 space-y-1 text-xs">
                {/* Steadfast Status */}
                {(row.original as any)?.steadfast_status && (
                  <div className="flex items-center gap-1">
                    <span className="font-medium text-gray-600">Status:</span>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        (row.original as any).courier_status ===
                        STEADFAST_RETURN_REQUEST
                          ? "bg-orange-100 text-orange-800"
                          : (row.original as any).steadfast_status === "delivered"
                          ? "bg-green-100 text-green-800"
                          : (row.original as any).steadfast_status ===
                              "in_review"
                            ? "bg-yellow-100 text-yellow-800"
                            : (row.original as any).steadfast_status ===
                                "cancelled"
                              ? "bg-red-100 text-red-800"
                              : "bg-blue-100 text-blue-800"
                      }`}
                      title={`Steadfast status: ${(row.original as any).steadfast_status}`}
                    >
                      {courierDisplayLabel(row.original as any)}
                    </span>
                  </div>
                )}

                {/* Steadfast Invoice (Tracking Code) */}
                {(row.original as any)?.steadfast_tracking_code && (
                  <div className="flex items-center gap-1">
                    <span className="font-medium text-gray-600">Invoice:</span>
                    {steadfastTrackingUrl(row.original as any) ? (
                      <Link
                        href={steadfastTrackingUrl(row.original as any)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 hover:underline font-mono text-xs bg-blue-50 px-1 py-0.5 rounded"
                      >
                        {(row.original as any).steadfast_tracking_code}
                      </Link>
                    ) : (
                      <span
                        className="font-mono text-xs bg-gray-100 text-gray-700 px-1 py-0.5 rounded"
                        title="Steadfast did not return a tracking link for this parcel. Copy the link from the Steadfast dashboard."
                      >
                        {(row.original as any).steadfast_tracking_code}
                      </span>
                    )}
                  </div>
                )}

                {/* Submitted At */}
                {(row.original as any)?.steadfast_sent_at && (
                  <div className="flex items-center gap-1">
                    <span className="font-medium text-gray-600">
                      Submitted:
                    </span>
                    <span className="text-gray-700">
                      {new Date(
                        (row.original as any).steadfast_sent_at,
                      ).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      {new Date(
                        (row.original as any).steadfast_sent_at,
                      ).toLocaleTimeString("en-GB", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Pathao Information */}
            {row.original.courier === "pathao" && (
              <div className="border-t pt-2 space-y-1 text-xs">
                {(row.original as any)?.pathao_status && (
                  <div className="flex items-center gap-1">
                    <span className="font-medium text-gray-600">Status:</span>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium capitalize ${
                        /deliver/i.test((row.original as any).pathao_status)
                          ? "bg-green-100 text-green-800"
                          : /cancel|return|fail/i.test(
                                (row.original as any).pathao_status,
                              )
                            ? "bg-red-100 text-red-800"
                            : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {String((row.original as any).pathao_status)
                        .replace(/^order\./, "")
                        .replace(/[-_.]/g, " ")}
                    </span>
                  </div>
                )}

                {(row.original as any)?.pathao_consignment_id && (
                  <div className="flex items-center gap-1">
                    <span className="font-medium text-gray-600">
                      Consignment:
                    </span>
                    <Link
                      href={`https://merchant.pathao.com/tracking?consignment_id=${encodeURIComponent(
                        (row.original as any).pathao_consignment_id,
                      )}&phone=${encodeURIComponent(
                        (phone || "").replace(/^\+?88/, ""),
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 hover:underline font-mono text-xs bg-blue-50 px-1 py-0.5 rounded"
                    >
                      {(row.original as any).pathao_consignment_id}
                    </Link>
                  </div>
                )}

                {typeof (row.original as any)?.pathao_delivery_fee ===
                  "number" && (
                  <div className="flex items-center gap-1">
                    <span className="font-medium text-gray-600">
                      Delivery fee:
                    </span>
                    <span className="text-gray-700">
                      ৳{(row.original as any).pathao_delivery_fee}
                    </span>
                  </div>
                )}

                {(row.original as any)?.pathao_sent_at && (
                  <div className="flex items-center gap-1">
                    <span className="font-medium text-gray-600">
                      Submitted:
                    </span>
                    <span className="text-gray-700">
                      {new Date(
                        (row.original as any).pathao_sent_at,
                      ).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      {new Date(
                        (row.original as any).pathao_sent_at,
                      ).toLocaleTimeString("en-GB", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "summary",
      meta: { className: "hidden xl:table-cell" },
      size: 150,
      header: "Summary",
      cell: ({ row }) => {
        // Calculate total discount (regular discount + coupon discount)
        const discountAmount = row?.original?.discount_amount || 0;
        const couponDiscountAmount = row?.original?.coupon_discount_amount || 0;
        const totalDiscount = discountAmount + couponDiscountAmount;

        return (
          <div className="flex flex-col gap-1 text-sm">
            <span className="text-blue-600">
              Total: {row?.original?.grand_total}
            </span>
            {totalDiscount > 0 && (
              <span className="text-orange-500">Less: {totalDiscount}</span>
            )}
            <span className="text-green-600">
              Paid: {row?.original?.paid_amount}
            </span>
            <span className="text-red-600">
              Due: {row?.original?.due_amount}
            </span>
          </div>
        );
      },
    },

    {
      accessorKey: "employee",
      meta: { className: "hidden lg:table-cell" },
      size: 160,
      header: "Employee",
      cell: ({ row }) => {
        return (
          <div className="flex flex-col gap-1">
            {row.original?.assigned_to?.name || "N/A"}
          </div>
        );
      },
    },
  ], [resolve, expandedRowId, setExpandedRowId, CopyButton, refreshKey, courierHistoryData, orderDetailsBasePath, selectAllDisabled]);
  const table = useReactTable({
    data,
    columns,
    getPaginationRowModel: getPaginationRowModel(),
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row._id,
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    pageCount: Math.ceil(total / currentLimit), // Calculate total pages correctly
    manualPagination: true,
    state: {
      sorting,
      columnFilters,
      pagination: {
        pageIndex: page - 1, // TanStack Table uses 0-based indexing
        pageSize: currentLimit,
      },
    },
  });
  useEffect(() => {
    setSelectedRows(
      table.getSelectedRowModel().rows.map((row) => row.original),
    );
  }, [table.getSelectedRowModel().rows, setSelectedRows]);

  const handleActionClick = (
    key: string,
    // toastMsg?: string,
    handler?: () => void,
  ) => {
    if (selectedRows.length === 0 && key !== "printSelected") {
      toast.error("No rows selected!");
      return;
    }

    if (handler) {
      handler();
    }
  };

  return (
    <div className="">
      <div className="flex flex-wrap items-center justify-between py-4 gap-4">
        {/* Results Count */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600 font-medium">
            {/* Showing 1 to 3 of 3 results */}
            Showing {data.length > 0 ? (page - 1) * currentLimit + 1 : 0} to{" "}
            {Math.min(page * currentLimit, total)} of {total} results
          </span>
          {/* {total > 0 && (
            <span className="text-xs text-gray-500">
              (Page {page} of {Math.ceil(total / currentLimit)})
            </span>
          )} */}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2">
            <div className="relative">
              <Input
                placeholder="Search orders..."
                value={localSearchValue}
                onChange={handleSearchChange}
                onBlur={() => flushSearch()}
                onKeyDown={(e) => {
                  if (e.key === "Enter") flushSearch();
                }}
                className="max-w-60 bg-white sm:focus-visible:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:outline-none pr-8"
              />
              {/* Show loading indicator when there's a pending search */}
              {localSearchValue !== searchValue &&
                localSearchValue.length > 0 && (
                  <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                  </div>
                )}
              {/* Show search icon when not searching */}
              {localSearchValue === searchValue && (
                <div className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400">
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </div>
              )}
            </div>

            {/* Refresh Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.refresh()}
              className="flex items-center gap-2 px-3 py-2 bg-white hover:bg-gray-50 border border-gray-300 rounded-md transition-colors duration-200 hover:border-primary/50"
              title="Refresh orders"
            >
              <svg
                className="h-4 w-4 text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="limit" className="text-sm font-medium">
              Show
            </label>
            <div className="relative">
              <select
                id="limit"
                value={currentLimit}
                disabled={isChangingLimit}
                onChange={(e) => {
                  const newLimit = Number(e.target.value);
                  setQuery({ limit: newLimit });
                  const params = new URLSearchParams(window.location.search);
                  params.set("limit", String(newLimit));
                  params.set("page", "1");
                  startLimitTransition(() => router.replace(`?${params.toString()}`));
                }}
                className="border rounded px-2 py-1 pr-8 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {limitOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {isChangingLimit && (
                <div className="absolute right-8 top-1/2 transform -translate-y-1/2 pointer-events-none">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent"></div>
                </div>
              )}
            </div>
            <label htmlFor="limit" className="text-sm font-medium">
              entries
            </label>
          </div>
        </div>
      </div>
      <div className="overflow-hidden rounded-md border bg-white/70 relative">
        {/* Loading overlay while new orders load (tab, filter, search, page, limit) */}
        {(isChangingLimit || isNavigating) && (
          <div
            role="status"
            className="absolute inset-0 bg-white/60 backdrop-blur-sm flex items-start justify-center z-10 rounded-md"
          >
            {/* Sticky so the spinner stays in view on a long (500+ row) page */}
            <div className="sticky top-32 my-16 flex flex-col items-center gap-3">
              <div className="animate-spin rounded-full h-8 w-8 border-3 border-primary border-t-transparent"></div>
              <p className="text-sm font-medium text-gray-600">
                Loading orders...
              </p>
            </div>
          </div>
        )}

        {/* Use Virtualized Table for large datasets */}
        {shouldUseVirtualized(data.length) ? (
          <VirtualizedTable
            columns={columns}
            data={data}
            table={table}
            expandedRowId={expandedRowId}
            onVisibleOrdersChange={onVisibleOrdersChange}
            renderExpandedRow={(row) => <div className="p-4 space-y-1">
              <div><strong>Name:</strong> {row.customer?.name}</div>
              <div><strong>Phone:</strong> {row.customer?.phone}</div>
              <div><strong>Status:</strong> {resolve(row.order_status).label}</div>
              <div><strong>Invoice ID:</strong> {row.invoice_id}</div>
              <div><strong>Address:</strong> {row.shipping_address}</div>
            </div>}
            onRowClick={(row) => {
              // Toggle row expansion
              if (expandedRowId === (row as any)._id) {
                setExpandedRowId(null);
              } else {
                setExpandedRowId((row as any)._id);
              }
            }}
          />
        ) : (
          // Regular table for smaller datasets
          // Auto layout: a column never shrinks below its content, so cells cannot
          // overlap. Sizes are preferred widths; the table scrolls only if it must.
          <Table className="w-full min-w-[640px] lg:min-w-0">
            <colgroup>
              {table.getVisibleLeafColumns().map((column) => (
                <col
                  key={column.id}
                  className={getColumnClass(column)}
                  style={{ width: column.getSize() }}
                />
              ))}
            </colgroup>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className={getColumnClass(header.column)}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row) => (
                  <React.Fragment key={row.id}>
                    <TableRow data-state={row.getIsSelected() && "selected"}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          className={cn(
                            "whitespace-normal break-words",
                            getColumnClass(cell.column),
                            row.original.is_duplicate ? "bg-yellow-600/20" : "",
                          )}
                          key={cell.id}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                    {expandedRowId === row.original._id && (
                      <TableRow>
                        <TableCell colSpan={columns.length}>
                          <div
                            className={`transition-all duration-300 ease-in-out p-4 bg-gray-50 rounded shadow overflow-hidden ${
                              expandedRowId === row.original._id
                                ? "max-h-72 opacity-100"
                                : "max-h-0 opacity-0"
                            }`}
                          >
                            <div>
                              <strong>Name:</strong>{" "}
                              {row.original?.customer?.name}
                            </div>
                            <div>
                              <strong>Phone:</strong>{" "}
                              {row.original.customer?.phone}
                            </div>
                            <div>
                              <strong>Status:</strong>{" "}
                              {resolve(row.original.order_status).label}
                            </div>
                            <div>
                              <strong>Invoice ID:</strong>{" "}
                              {row.original.invoice_id}
                            </div>
                            <div>
                              <strong>Address:</strong>{" "}
                              {row.original.shipping_address}
                            </div>
                            {/* Add more fields as needed */}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-24 text-center"
                  >
                    No results.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>
      <Pagination
        pagination={{
          page: page,
          limit: currentLimit,
          total: total,
          totalPages: Math.ceil(total / currentLimit),
        }}
        currentPage={page}
        updateQuery={(key, value) => {
          const params = new URLSearchParams(window.location.search);
          params.set(key, value);
          startNavigation(() => router.replace(`?${params.toString()}`));
        }}
      />
      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="rounded-xl border bg-gradient-to-b from-background to-amber-50/70 p-4 shadow-sm">
        <h5 className="text-xl font-semibold mb-2">Actions</h5>
        <hr className="mb-4" />
        <div className="flex flex-wrap gap-3">
          {/* {actionButtons.map((btn) => (
            <>
              {btn.key === "printSelected" ? (
                <StrictUserPermissionsWrapper
                  permission={PERMISSIONS.ORDER.PRINT_SELECTED}
                >
                  <Button
                    key={btn.key}
                    variant={btn.key === "printSelected" ? "ghost" : "outline"}
                    className={btn.color}
                    onClick={() =>
                      // handleActionClick(btn.key, btn.toastMsg, btn.handler)
                      handleActionClick(btn.key, btn.handler)
                    }
                  >
                    {btn.label}
                  </Button>
                </StrictUserPermissionsWrapper>
              ) : (
                <>
                  <Button
                    key={btn.key}
                    variant={"outline"}
                    className={btn.color}
                    onClick={() =>
                      // handleActionClick(btn.key, btn.toastMsg, btn.handler)
                      handleActionClick(btn.key, btn.handler)
                    }
                  >
                    {btn.label}
                  </Button>
                </>
              )}
            </>
          ))} */}
          <div className="flex flex-wrap gap-3">
            {/* Print Selected Button */}
            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.ORDER.PRINT_SELECTED}
            >
              <Button
                variant="ghost"
                className="bg-blue-600 hover:bg-blue-700 text-white hover:text-white"
                disabled={preparingAction}
                onClick={() =>
                  handleActionClick("printSelected", handlePrintSelected)
                }
              >
                {preparingAction && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Print Selected
              </Button>
            </StrictUserPermissionsWrapper>

            {/* Print Barcode Button */}
            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.ORDER.PRINT_BARCODE}
            >
              <Button
                variant="outline"
                className="border-green-600 text-white bg-emerald-500"
                onClick={() =>
                  handleActionClick("printBarcode", handlePrintBarcode)
                }
              >
                Print Barcode
              </Button>
            </StrictUserPermissionsWrapper>

            {/* Export Button */}
            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.ORDER.EXPORT_ORDER_DATA}
            >
              <Button
                variant="outline"
                className="border-rose-600 text-white bg-rose-500"
                disabled={preparingAction}
                onClick={() =>
                  handleActionClick("export", handleExportSelected)
                }
              >
                {preparingAction && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Export
              </Button>
            </StrictUserPermissionsWrapper>

            {/* Send SMS Button */}
            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.ORDER.ORDER_SEND_SMS}
            >
              <Button
                variant="outline"
                className="border-pink-600 text-white bg-pink-500"
                onClick={() => handleActionClick("sendSMS", handleSendSMS)}
              >
                Send SMS
              </Button>
            </StrictUserPermissionsWrapper>

            {/* Unlink from Courier Button - in_courier orders only */}
            {showUnlinkAction && (
              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.ORDER.BULK_COURIER_SUBMISSION}
              >
                <Button
                  variant="outline"
                  className="border-amber-600 text-white bg-amber-500 hover:bg-amber-600 hover:text-white"
                  onClick={() =>
                    handleActionClick("unlinkCourier", handleUnlinkFromCourier)
                  }
                  disabled={selectedInCourierOrders.length === 0}
                >
                  <Truck className="h-4 w-4 mr-2" />
                  Unlink from Courier
                  {selectedInCourierOrders.length > 0
                    ? ` (${selectedInCourierOrders.length})`
                    : ""}
                </Button>
              </StrictUserPermissionsWrapper>
            )}

            {/* IVR Call Button */}
            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.ORDER.IVR_CALL}
            >
              <Button
                variant="outline"
                className="border-purple-600 text-white bg-purple-500"
                onClick={() => handleActionClick("ivrCall", handleIVRCall)}
                disabled={isSendingIVR}
              >
                <PhoneIncoming className="h-4 w-4 mr-2" />
                {isSendingIVR ? "Sending IVR..." : "IVR Call"}
              </Button>
            </StrictUserPermissionsWrapper>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-6">
          <StrictUserPermissionsWrapper permission={PERMISSIONS.ORDER.TRANSFER}>
            <div>
              <h5 className="text-md text-[#333333] mt-5 font-semibold mb-2">
                Transfer To*
              </h5>
              <SelectComboWithSearch
                options={employee}
                placeholder="Select an Employee"
                className="w-auto"
                value={
                  employee.find((emp) => emp?.value === selectedEmployeeId)
                    ?.value || undefined
                }
                onChange={(data) => setSelectedEmployeeId(data)}
              />
              <TransferButton
                selectedEmployeeId={selectedEmployeeId}
                table={table}
              />
            </div>
          </StrictUserPermissionsWrapper>

          {/* Bulk Status Change Section */}
          {statusOptions.length > 0 && (
            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.ORDER.BULK_UPDATE_STATUS}
            >
              <div>
                <h5 className="text-md mt-5 text-[#333333] font-semibold mb-2">
                  Change Status*
                </h5>
                <div className="">
                  <div className="">
                    <SelectComboWithSearch
                      options={statusOptions}
                      placeholder="Select Status"
                      className="w-auto"
                      value={selectedStatusForChange}
                      onChange={(data) =>
                        setSelectedStatusForChange(data || "")
                      }
                    />
                  </div>
                  <Button
                    onClick={handleBulkStatusChange}
                    disabled={
                      !selectedStatusForChange ||
                      selectedRows.length === 0 ||
                      isUpdatingStatus
                    }
                    className="bg-green-600 hover:bg-green-700 mt-4 text-white"
                  >
                    {isUpdatingStatus ? "Updating..." : "Change Status"}
                  </Button>
                </div>
                {selectedRows.length > 0 && selectedStatusForChange && (
                  <p className="text-sm text-gray-600 mt-2">
                    Will update {selectedRows.length} order(s) to{" "}
                    <strong>{resolve(selectedStatusForChange).label}</strong>
                  </p>
                )}
              </div>
            </StrictUserPermissionsWrapper>
          )}

          {/* Courier Status Sync Section - catch orders up with the courier
              panel when webhook events were missed */}
          <StrictUserPermissionsWrapper
            permission={PERMISSIONS.ORDER.COURIER_STATUS_SYNC}
          >
            <div>
              <h5 className="text-md mt-5 text-[#333333] font-semibold mb-2">
                Sync Courier Status
              </h5>
              <p className="text-xs text-gray-500 mb-2 max-w-[260px]">
                Re-check selected orders against Pathao/Steadfast and apply any
                status updates the webhook missed.
              </p>
              <Button
                onClick={handleSyncCourierStatus}
                disabled={selectedRows.length === 0 || isSyncingCourier}
                className="bg-slate-700 hover:bg-slate-800 mt-2 text-white flex items-center gap-2"
              >
                <RefreshCw
                  className={cn("h-4 w-4", isSyncingCourier && "animate-spin")}
                />
                {isSyncingCourier
                  ? "Syncing..."
                  : `Sync Courier Status (${selectedRows.length})`}
              </Button>
            </div>
          </StrictUserPermissionsWrapper>

          {/* Send to Steadfast Section - Only show when in confirmed tab or viewing confirmed orders */}
          {query.ref === "confirmed" && (
            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.ORDER.BULK_COURIER_SUBMISSION}
            >
              <div>
                <h5 className="text-md mt-5 text-[#333333] font-semibold mb-2">
                  Send to Steadfast
                </h5>

                {/* Export Failed Orders Button */}
                {failedSteadfastOrders.length > 0 && (
                  <Button
                    onClick={handleExportFailedSteadfast}
                    className="mb-3 bg-red-500 hover:bg-red-600 text-white flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Export Failed ({failedSteadfastOrders.length})
                  </Button>
                )}

                {failedSteadfastOrders.length > 0 && (
                  <Button
                    onClick={handleRetryFailedSteadfast}
                    className="mb-3 ml-2 bg-orange-500 hover:bg-orange-600 text-white flex items-center gap-2"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Retry failed ({failedSteadfastOrders.length})
                  </Button>
                )}

                {/* Account Selection for Bulk Send */}
                {steadfastAccounts && steadfastAccounts.length > 1 && (
                  <div className="mb-3">
                    <SelectComboWithSearch
                      options={(steadfastAccounts || []).map((account) => ({
                        value: account.id,
                        label:
                          account.account_name +
                          (account.account_label
                            ? ` (${account.account_label})`
                            : ""),
                      }))}
                      placeholder="Select Account"
                      className="w-auto"
                      value={selectedBulkAccountId}
                      onChange={(data) => {
                        console.log(
                          "🔍 Account selection changed:",
                          data,
                          "Previous:",
                          selectedBulkAccountId,
                        );
                        setSelectedBulkAccountId(data || "");
                      }}
                    />
                  </div>
                )}

                {/* Single account indicator */}
                {steadfastAccounts && steadfastAccounts.length === 1 && (
                  <div className="mb-3 flex items-center gap-2 text-sm text-gray-600 bg-gray-100 p-2 rounded">
                    <Truck className="h-4 w-4" />
                    <span>
                      Using account:{" "}
                      <strong>{steadfastAccounts[0]?.account_name}</strong>
                      {steadfastAccounts[0]?.account_label && (
                        <span className="text-gray-500">
                          ({steadfastAccounts[0].account_label})
                        </span>
                      )}
                    </span>
                  </div>
                )}

                {/* No accounts warning */}
                {steadfastAccounts &&
                  steadfastAccounts.length === 0 &&
                  !isLoadingAccounts && (
                    <div className="mb-3 text-sm text-amber-600 bg-amber-50 p-2 rounded border border-amber-200">
                      ⚠️ No active Steadfast accounts found. Please add accounts
                      in Delivery Partners settings.
                    </div>
                  )}

                <div className="">
                  <Button
                    onClick={handleBulkSendToSteadfast}
                    disabled={
                      selectedRows.length === 0 ||
                      isSteadfastDialogOpen ||
                      isLoadingAccounts ||
                      selectedRows.filter(
                        (order) => order.order_status === "confirmed",
                      ).length === 0 ||
                      (steadfastAccounts?.length > 0 &&
                        !selectedBulkAccountId) ||
                      steadfastAccounts?.length === 0
                    }
                    className="bg-gradient-to-b from-orange-400 to-orange-700 hover:bg-orange-700 mt-2 text-white flex items-center gap-2"
                  >
                    <Truck className="h-4 w-4" />
                    {isSteadfastDialogOpen ? "Opening..." : "Send to Steadfast"}
                  </Button>
                </div>
                {selectedRows.length > 0 && (
                  <p className="text-sm text-gray-600 mt-2">
                    {
                      selectedRows.filter(
                        (order) => order.order_status === "confirmed",
                      ).length
                    }{" "}
                    confirmed orders selected
                    {selectedRows.length >
                      selectedRows.filter(
                        (order) => order.order_status === "confirmed",
                      ).length && (
                      <span className="text-yellow-600">
                        {" "}
                        (
                        {selectedRows.length -
                          selectedRows.filter(
                            (order) => order.order_status === "confirmed",
                          ).length}{" "}
                        non-confirmed orders will be skipped)
                      </span>
                    )}
                  </p>
                )}
              </div>
            </StrictUserPermissionsWrapper>
          )}

          {/* Send to Pathao - shown only when a Pathao account is active */}
          {query.ref === "confirmed" && (
            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.ORDER.BULK_COURIER_SUBMISSION}
            >
              <PathaoBulkSend
                selectedOrders={selectedRows}
                onFinished={() => {
                  setSelectedRows([]);
                  setTimeout(() => router.refresh(), 100);
                }}
              />
            </StrictUserPermissionsWrapper>
          )}
        </div>
        </section>
        <OrderTableSummaryCard summary={tableSummary} orderCount={data.length} />
      </div>

      {/* Export Dialog */}
      <ExportDialog
        isOpen={isExportDialogOpen}
        onClose={() => setIsExportDialogOpen(false)}
        selectedOrders={exportOrders}
      />

      {/* Send SMS Dialog */}
      <SendSMSDialog
        isOpen={isSMSDialogOpen}
        onClose={() => setIsSMSDialogOpen(false)}
        selectedOrders={Array.from(selectedRows)}
      />

      {/* Unlink from Courier Dialog */}
      <UnlinkCourierDialog
        isOpen={isUnlinkDialogOpen}
        onClose={() => setIsUnlinkDialogOpen(false)}
        // Full selection, so the dialog can report the mixed-selection skips
        orders={selectedRows}
        onUnlinked={() => {
          setSelectedRows([]);
          router.refresh();
        }}
      />

      {/* Steadfast Progress Dialog with SSE streaming */}
      <SteadfastProgressDialog
        isOpen={isSteadfastDialogOpen}
        onClose={() => {
          setIsSteadfastDialogOpen(false);
          // Clear selections and refresh after modal closes
          setSelectedRows([]);
          setTimeout(() => router.refresh(), 100);
        }}
        orderIds={steadfastDialogOrderIds}
        accountId={steadfastAccountId}
        onComplete={handleSteadfastComplete}
      />
    </div>
  );
}

const moneyFormatter = new Intl.NumberFormat("en-BD", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function OrderTableSummaryCard({
  summary,
  orderCount,
}: {
  summary: ReturnType<typeof calculateOrderTableSummary>;
  orderCount: number;
}) {
  const rows = [
    { label: "Product Total", value: summary.productTotal },
    { label: "Total Shipping", value: summary.shipping },
    { label: "Discount", value: summary.discount },
    { label: "Grand Total", value: summary.grandTotal, strong: true },
    { label: "Paid", value: summary.paid },
    { label: "Due", value: summary.due, due: true },
    { label: "Return/Damage", value: summary.returnAmount, returned: true },
    {
      label: "Return Discount",
      value: summary.returnDiscount,
      returned: true,
    },
  ];

  return (
    <aside className="overflow-hidden rounded-xl border bg-background shadow-sm">
      <div className="border-b bg-muted/30 px-5 py-4">
        <h5 className="text-lg font-semibold">Summary</h5>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Current page - {orderCount} order{orderCount === 1 ? "" : "s"}
        </p>
      </div>
      <dl className="space-y-2 px-5 py-4 text-sm">
        {rows.map((row) => (
          <div
            key={row.label}
            className={cn(
              "flex items-center justify-between gap-4",
              row.strong && "border-y py-2 font-semibold",
              row.returned && "font-medium text-orange-600",
              row.due && "font-medium text-red-600",
            )}
          >
            <dt>{row.label}</dt>
            <dd className="shrink-0 tabular-nums">
              {moneyFormatter.format(row.value)} Tk
            </dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}
