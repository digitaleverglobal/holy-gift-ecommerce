"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  X,
  Download,
  Send,
  Calendar,
  Clock,
  Package,
  User,
  Phone,
  StickyNote,
  MessageSquare,
  Plus,
  Check,
  XCircle,
  FileText,
  Ban,
  Cake,
  Eye,
} from "lucide-react";
import { IFollowUp, IFollowUpFilters, IPaginationData } from "../types";
import { format } from "date-fns";
import { getFullUrl } from "@/lib/uploadToCloud";
import Pagination from "@/components/Shared/Pagination";
import { toast } from "sonner";
import { exportFollowups } from "../server/exportFollowups";
import { updateSMSStatus } from "../server/updateSMSStatus";
import { transferFollowups } from "../server/transferFollowups";
import { addFollowupNote } from "../server/addFollowupNote";
import { addCustomerNote } from "../server/addCustomerNote";
import { updateFollowupStatus } from "../server/updateFollowupStatus";
import { useRouter } from "next/navigation";
import { BulkFollowupModal } from "./BulkFollowupModal";
import { CourierHistoryDisplay } from "@/features/admin/order-management/orders/components/CourierHistoryDisplay";
import { SkipFollowupModal } from "./SkipFollowupModal";
import { FollowupDetailsModal } from "./FollowupDetailsModal";

interface FollowUpTableProps {
  followups: IFollowUp[];
  filters: IFollowUpFilters;
  pagination: IPaginationData;
  onFiltersChange: (filters: IFollowUpFilters) => void;
  // onSendSMS: (selectedIds: string[]) => void;
  // onTransfer: (selectedIds: string[], employeeId: string) => void;
  employees: { label: string; value: string }[];
  products: { label: string; value: string }[];
  tags: { label: string; value: string }[];
  isSuperAdmin: boolean;
}

const STATUS_COLORS = {
  listed: "bg-blue-100 text-blue-700 border-blue-200",
  negative: "bg-red-100 text-red-700 border-red-200",
  done: "bg-green-100 text-green-700 border-green-200",
};

const SMS_STATUS_COLORS = {
  sent: "bg-green-100 text-green-700",
  pending: "bg-yellow-100 text-yellow-700",
  failed: "bg-red-100 text-red-700",
};

export function FollowUpTable({
  followups,
  filters,
  pagination,
  onFiltersChange,
  // onSendSMS,
  // onTransfer,
  employees,
  products,
  tags,
  isSuperAdmin,
}: FollowUpTableProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [transferEmployee, setTransferEmployee] = useState("");
  const [dateRange, setDateRange] = useState({
    from: filters.followup_date_from || "",
    to: filters.followup_date_to || "",
  });
  const [noNoteAdded, setNoNoteAdded] = useState(false);
  const router = useRouter();
  console.log("Folll", followups);
  // SMS Modal State
  const [isSMSDialogOpen, setIsSMSDialogOpen] = useState(false);
  const [smsMessage, setSmsMessage] = useState("");
  const [isSendingSMS, setIsSendingSMS] = useState(false);

  // Notes Modal State
  const [isNotesDialogOpen, setIsNotesDialogOpen] = useState(false);
  const [selectedFollowupId, setSelectedFollowupId] = useState<string | null>(
    null
  );
  const [newNote, setNewNote] = useState("");
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [viewingNotes, setViewingNotes] = useState<any[]>([]);

  // Customer Notes Modal State
  const [isCustomerNotesDialogOpen, setIsCustomerNotesDialogOpen] =
    useState(false);
  const [selectedCustomerFollowupId, setSelectedCustomerFollowupId] = useState<
    string | null
  >(null);
  const [newCustomerNote, setNewCustomerNote] = useState("");
  const [isAddingCustomerNote, setIsAddingCustomerNote] = useState(false);
  const [viewingCustomerNotes, setViewingCustomerNotes] = useState<any[]>([]);

  // Bulk Follow-up Modal State
  const [isBulkFollowupModalOpen, setIsBulkFollowupModalOpen] = useState(false);

  // Skip Follow-up Modal State
  const [isSkipModalOpen, setIsSkipModalOpen] = useState(false);
  const [skipFollowupData, setSkipFollowupData] = useState<{
    id: string | null;
    customerName: string;
    isSkipped: boolean;
    skipReason?: string;
  }>({
    id: null,
    customerName: "",
    isSkipped: false,
  });

  // Follow-up Details Modal State
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [detailsFollowupId, setDetailsFollowupId] = useState<string | null>(null);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(followups.map((f) => f._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds([...selectedIds, id]);
    } else {
      setSelectedIds(selectedIds.filter((selectedId) => selectedId !== id));
    }
  };

  const handleClearFilters = () => {
    setDateRange({ from: "", to: "" });
    setNoNoteAdded(false);
    onFiltersChange({
      followup_date_from: undefined,
      followup_date_to: undefined,
      delivered_at: undefined,
      status: undefined,
      product: undefined,
      employee: undefined,
      tag: undefined,
      search: undefined,
      skip_followup: undefined,
      is_birthday_followup: undefined,
    });
  };

  const exportToCSV = () => {
    try {
      if (!followups || followups.length === 0) {
        toast.error("No data to export");
        return;
      }

      const headers = [
        "SL No",
        "Date",
        "Customer Name",
        "Phone Number",
        "Status",
        "Product Title",
        "Quantity",
        "SMS Status",
        "Assigned To",
      ];

      const csvData = followups
        .map((followup, index) => {
          try {
            // Get product details from order_items
            const productTitles =
              followup.order_items && followup.order_items.length > 0
                ? followup.order_items
                    .map(
                      (item: any) =>
                        item.product_variant_id?.product_id?.title ||
                        "Unknown Product"
                    )
                    .join(", ")
                : "-";

            const quantities =
              followup.order_items && followup.order_items.length > 0
                ? followup.order_items
                    .map((item: any) => item.quantity || 0)
                    .join(", ")
                : "-";

            // Get assigned employee name
            let assignedTo = "-";
            if (followup.assigned_to) {
              if (
                typeof followup.assigned_to === "object" &&
                followup.assigned_to.name
              ) {
                assignedTo = followup.assigned_to.name;
              } else if (typeof followup.assigned_to === "string") {
                assignedTo = followup.assigned_to;
              }
            }

            return [
              index + 1,
              followup.schedule_date
                ? format(new Date(followup.schedule_date), "MMM dd, yyyy")
                : "-",
              typeof followup.customer_id === "object" &&
              followup.customer_id?.name
                ? followup.customer_id.name
                : "N/A",
              followup.phone || "",
              followup.status || "",
              productTitles,
              quantities,
              followup.sms_status || "-",
              assignedTo,
            ];
          } catch (err) {
            console.error("Error processing followup:", followup, err);
            return [];
          }
        })
        .filter((row) => row.length > 0);

      const csvContent = [
        headers.join(","),
        ...csvData.map((row) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `followups-${new Date().toISOString().split("T")[0]}.csv`
      );
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success("Data exported to CSV successfully");
    } catch (error) {
      console.error("Export to CSV error:", error);
      toast.error(
        `Failed to export data: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  };

  const exportToExcel = () => {
    try {
      if (!followups || followups.length === 0) {
        toast.error("No data to export");
        return;
      }

      const headers = [
        "SL No",
        "Date",
        "Customer Name",
        "Phone Number",
        "Status",
        "Product Title",
        "Quantity",
        "SMS Status",
        "Assigned To",
      ];

      const excelData = followups
        .map((followup, index) => {
          try {
            // Get product details from order_items
            const productTitles =
              followup.order_items && followup.order_items.length > 0
                ? followup.order_items
                    .map(
                      (item: any) =>
                        item.product_variant_id?.product_id?.title ||
                        "Unknown Product"
                    )
                    .join(", ")
                : "-";

            const quantities =
              followup.order_items && followup.order_items.length > 0
                ? followup.order_items
                    .map((item: any) => item.quantity || 0)
                    .join(", ")
                : "-";

            // Get assigned employee name
            let assignedTo = "-";
            if (followup.assigned_to) {
              if (
                typeof followup.assigned_to === "object" &&
                followup.assigned_to.name
              ) {
                assignedTo = followup.assigned_to.name;
              } else if (typeof followup.assigned_to === "string") {
                assignedTo = followup.assigned_to;
              }
            }

            return [
              index + 1,
              followup.schedule_date
                ? format(new Date(followup.schedule_date), "MMM dd, yyyy")
                : "-",
              typeof followup.customer_id === "object" &&
              followup.customer_id?.name
                ? followup.customer_id.name
                : "N/A",
              followup.phone || "",
              followup.status || "",
              productTitles,
              quantities,
              followup.sms_status || "-",
              assignedTo,
            ];
          } catch (err) {
            console.error("Error processing followup:", followup, err);
            return [];
          }
        })
        .filter((row) => row.length > 0);

      // Create HTML table
      const htmlTable = `
        <table>
          <thead>
            <tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${excelData
              .map(
                (row) =>
                  `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`
              )
              .join("")}
          </tbody>
        </table>
      `;

      const blob = new Blob([htmlTable], {
        type: "application/vnd.ms-excel;charset=utf-8;",
      });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `followups-${new Date().toISOString().split("T")[0]}.xls`
      );
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success("Data exported to Excel successfully");
    } catch (error) {
      console.error("Export to Excel error:", error);
      toast.error(
        `Failed to export data: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  };

  const handleSendSMS = () => {
    if (selectedIds.length === 0) {
      toast.error("Please select at least one followup");
      return;
    }
    setIsSMSDialogOpen(true);
  };

  const handleCloseSMSDialog = () => {
    if (!isSendingSMS) {
      setIsSMSDialogOpen(false);
      setSmsMessage("");
    }
  };

  const handleConfirmSendSMS = async () => {
    if (!smsMessage.trim()) {
      toast.error("Please enter a message");
      return;
    }

    // Check SMS message length
    if (smsMessage.length > 160) {
      toast.warning(
        "Message exceeds 160 characters. It may be split into multiple messages."
      );
    }

    setIsSendingSMS(true);

    try {
      // Get phone numbers from selected followups
      const selectedFollowups = followups.filter((f) =>
        selectedIds.includes(f._id)
      );
      const phoneNumbers = selectedFollowups.map((f) => f.phone);

      // Validate phone numbers
      if (phoneNumbers.length === 0) {
        toast.error("No valid phone numbers found");
        setIsSendingSMS(false);
        return;
      }

      // Call the SMS API
      const response = await fetch("/api/sms/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phoneNumbers: phoneNumbers,
          message: smsMessage.trim(),
        }),
      });

      const result = await response.json();

      if (result.success) {
        // Update SMS status in database
        const updateResult = await updateSMSStatus({
          followupIds: selectedIds,
          smsStatus: "sent",
          smsMessage: smsMessage.trim(),
        });

        if (updateResult.success) {
          toast.success(
            `SMS sent successfully to ${phoneNumbers.length} customer(s)`
          );
        } else {
          toast.warning(
            `SMS sent but failed to update status: ${updateResult.error}`
          );
        }

        setIsSMSDialogOpen(false);
        setSmsMessage("");
        setSelectedIds([]);

        // Reload the page to show updated SMS status
        // window.location.reload();
        router.refresh();
      } else {
        // Update SMS status to failed
        await updateSMSStatus({
          followupIds: selectedIds,
          smsStatus: "failed",
        });

        toast.error(result.message || "Failed to send SMS");

        if (result.data?.errors) {
          console.error("SMS sending errors:", result.data.errors);
        }
      }
    } catch (error) {
      console.error("Error sending SMS:", error);
      toast.error("Failed to send SMS - network error");
    } finally {
      setIsSendingSMS(false);
    }
  };

  const handleTransfer = async () => {
    if (selectedIds.length === 0) {
      toast.error("Please select at least one followup");
      return;
    }
    if (!transferEmployee) {
      toast.error("Please select an employee to transfer to");
      return;
    }

    try {
      // Call the transfer server action
      const result = await transferFollowups({
        followupIds: selectedIds,
        employeeId: transferEmployee,
      });

      if (result.success) {
        toast.success(
          `Successfully transferred ${result.data?.transferredCount} follow-up(s) to employee`
        );
        setTransferEmployee("");
        setSelectedIds([]);

        // Reload the page to show updated assignments
        router.refresh();
      } else {
        toast.error(result.error || "Failed to transfer follow-ups");
      }
    } catch (error) {
      console.error("Error transferring follow-ups:", error);
      toast.error("Failed to transfer follow-ups");
    }
  };

  const handleOpenNotesDialog = (followupId: string, notes: any[]) => {
    setSelectedFollowupId(followupId);
    setViewingNotes(notes || []);
    setIsNotesDialogOpen(true);
  };

  const handleCloseNotesDialog = () => {
    if (!isAddingNote) {
      setIsNotesDialogOpen(false);
      setSelectedFollowupId(null);
      setNewNote("");
      setViewingNotes([]);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) {
      toast.error("Please enter a note");
      return;
    }

    if (!selectedFollowupId) {
      toast.error("No follow-up selected");
      return;
    }

    setIsAddingNote(true);

    try {
      const result = await addFollowupNote({
        followupId: selectedFollowupId,
        noteText: newNote.trim(),
      });

      if (result.success) {
        toast.success("Note added successfully");
        setNewNote("");
        setIsNotesDialogOpen(false);
        setSelectedFollowupId(null);
        setViewingNotes([]);

        // Refresh to show new note
        router.refresh();
      } else {
        toast.error(result.error || "Failed to add note");
      }
    } catch (error) {
      console.error("Error adding note:", error);
      toast.error("Failed to add note");
    } finally {
      setIsAddingNote(false);
    }
  };

  const handleOpenCustomerNotesDialog = (
    followupId: string,
    customerNotes: any[]
  ) => {
    setSelectedCustomerFollowupId(followupId);
    setViewingCustomerNotes(customerNotes || []);
    setIsCustomerNotesDialogOpen(true);
  };

  const handleCloseCustomerNotesDialog = () => {
    if (!isAddingCustomerNote) {
      setIsCustomerNotesDialogOpen(false);
      setSelectedCustomerFollowupId(null);
      setNewCustomerNote("");
      setViewingCustomerNotes([]);
    }
  };

  const handleAddCustomerNote = async () => {
    if (!newCustomerNote.trim()) {
      toast.error("Please enter a customer note");
      return;
    }

    if (!selectedCustomerFollowupId) {
      toast.error("No follow-up selected");
      return;
    }

    setIsAddingCustomerNote(true);

    try {
      const result = await addCustomerNote({
        followupId: selectedCustomerFollowupId,
        noteText: newCustomerNote.trim(),
      });

      if (result.success) {
        toast.success("Customer note added successfully");
        setNewCustomerNote("");
        setIsCustomerNotesDialogOpen(false);
        setSelectedCustomerFollowupId(null);
        setViewingCustomerNotes([]);

        // Refresh to show new note
        router.refresh();
      } else {
        toast.error(result.error || "Failed to add customer note");
      }
    } catch (error) {
      console.error("Error adding customer note:", error);
      toast.error("Failed to add customer note");
    } finally {
      setIsAddingCustomerNote(false);
    }
  };

  const handleStatusChange = async (
    followupId: string,
    newStatus: "negative" | "done"
  ) => {
    try {
      const result = await updateFollowupStatus({
        followupId,
        status: newStatus,
      });

      if (result.success) {
        toast.success(
          `Status updated to ${newStatus === "done" ? "Done" : "Negative"}`
        );
        router.refresh();
      } else {
        toast.error(result.error || "Failed to update status");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Failed to update status");
    }
  };

  const handleOpenSkipModal = (
    followupId: string,
    customerName: string,
    isSkipped: boolean,
    skipReason?: string
  ) => {
    setSkipFollowupData({
      id: followupId,
      customerName,
      isSkipped,
      skipReason,
    });
    setIsSkipModalOpen(true);
  };

  const handleCloseSkipModal = () => {
    setIsSkipModalOpen(false);
    setSkipFollowupData({
      id: null,
      customerName: "",
      isSkipped: false,
    });
  };

  const handleSkipComplete = () => {
    router.refresh();
  };

  const handleOpenDetailsModal = (followupId: string) => {
    setDetailsFollowupId(followupId);
    setIsDetailsModalOpen(true);
  };

  const handleCloseDetailsModal = () => {
    setIsDetailsModalOpen(false);
    setDetailsFollowupId(null);
  };

  return (
    <div className="space-y-6">
      {/* Filtering Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Filtering</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* First Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Followup Date Range */}
            <div className="space-y-2">
              <Label htmlFor="followup-date" className="text-sm font-medium">
                Followup Date
              </Label>
              <div className="flex gap-2">
                <Input
                  type="date"
                  value={dateRange.from}
                  onChange={(e) => {
                    const newFrom = e.target.value;
                    setDateRange({ ...dateRange, from: newFrom });
                    onFiltersChange({
                      ...filters,
                      followup_date_from: newFrom,
                    });
                  }}
                  className="text-sm"
                />
                <Input
                  type="date"
                  value={dateRange.to}
                  onChange={(e) => {
                    const newTo = e.target.value;
                    setDateRange({ ...dateRange, to: newTo });
                    onFiltersChange({
                      ...filters,
                      followup_date_to: newTo,
                    });
                  }}
                  className="text-sm"
                />
              </div>
              {/* <div className="flex items-center space-x-2 mt-2">
                <Checkbox
                  id="no-note"
                  checked={noNoteAdded}
                  onCheckedChange={(checked) => {
                    setNoNoteAdded(checked as boolean);
                    // You can add filtering logic based on this
                  }}
                />
                <label
                  htmlFor="no-note"
                  className="text-sm text-gray-600 cursor-pointer"
                >
                  No note added in followup date
                </label>
              </div> */}
            </div>

            {/* Delivered At */}
            <div className="space-y-2">
              <Label htmlFor="delivered-at" className="text-sm font-medium">
                Delivered At
              </Label>
              <Select
                value={filters.delivered_at || "all"}
                onValueChange={(value) =>
                  onFiltersChange({
                    ...filters,
                    delivered_at: value === "all" ? undefined : value,
                  })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All Time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="yesterday">Yesterday</SelectItem>
                  <SelectItem value="last_7_days">Last 7 Days</SelectItem>
                  <SelectItem value="last_30_days">Last 30 Days</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Status */}
            <div className="space-y-2">
              <Label htmlFor="status" className="text-sm font-medium">
                Status
              </Label>
              <Select
                value={filters.status || "all"}
                onValueChange={(value) =>
                  onFiltersChange({
                    ...filters,
                    status: value === "all" ? undefined : value,
                  })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="listed">Listed</SelectItem>
                  <SelectItem value="done">Done</SelectItem>
                  <SelectItem value="negative">Negative</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Second Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Product */}
            <div className="space-y-2">
              <Label htmlFor="product" className="text-sm font-medium">
                Product
              </Label>
              <Select
                value={filters.product || "all"}
                onValueChange={(value) =>
                  onFiltersChange({ ...filters, product: value === "all" ? undefined : value })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Search Product" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Products</SelectItem>
                  {products.map((product) => (
                    <SelectItem key={product.value} value={product.value}>
                      {product.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Employee - Only visible for superadmin */}
            {isSuperAdmin && (
              <div className="space-y-2">
                <Label htmlFor="employee" className="text-sm font-medium">
                  Employee
                </Label>
                <Select
                  value={filters.employee || "all"}
                  onValueChange={(value) =>
                    onFiltersChange({ ...filters, employee: value === "all" ? undefined : value })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Search Employee" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Employees</SelectItem>
                    {employees.map((employee) => (
                      <SelectItem key={employee.value} value={employee.value}>
                        {employee.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Tag Filter */}
            <div className="space-y-2">
              <Label htmlFor="tag" className="text-sm font-medium">
                Tag
              </Label>
              <Select
                value={filters.tag || "all"}
                onValueChange={(value) =>
                  onFiltersChange({ ...filters, tag: value === "all" ? undefined : value })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Tag" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tags</SelectItem>
                  {tags.map((tag) => (
                    <SelectItem key={tag.value} value={tag.value}>
                      {tag.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Third Row - Phase 6: New Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Skip Follow-up Filter */}
            <div className="space-y-2">
              <Label htmlFor="skip-followup" className="text-sm font-medium">
                Skip Status
              </Label>
              <Select
                value={filters.skip_followup || "all"}
                onValueChange={(value) =>
                  onFiltersChange({
                    ...filters,
                    skip_followup: value === "all" ? undefined : value,
                  })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All Follow-ups" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Follow-ups</SelectItem>
                  <SelectItem value="active">Active Only</SelectItem>
                  <SelectItem value="skipped">Skipped Only</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Birthday Follow-up Filter */}
            <div className="space-y-2">
              <Label htmlFor="birthday-followup" className="text-sm font-medium">
                Follow-up Type
              </Label>
              <Select
                value={filters.is_birthday_followup || "all"}
                onValueChange={(value) =>
                  onFiltersChange({
                    ...filters,
                    is_birthday_followup: value === "all" ? undefined : value,
                  })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="birthday">Birthday Only</SelectItem>
                  <SelectItem value="regular">Regular Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={handleClearFilters}
              className="gap-2"
            >
              <X className="h-4 w-4" />
              Clear Filter
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Customer Followup Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold">
              Customer Followup
            </CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Show</span>
              <Select
                value={filters.limit?.toString() || "10"}
                onValueChange={(value) =>
                  onFiltersChange({ ...filters, limit: parseInt(value) })
                }
              >
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-sm text-gray-600">entries</span>
              <div className="ml-4">
                <Input
                  type="search"
                  placeholder="Search:"
                  value={filters.search || ""}
                  onChange={(e) =>
                    onFiltersChange({ ...filters, search: e.target.value })
                  }
                  className="w-64"
                />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-12">
                    <Checkbox
                      checked={
                        selectedIds.length === followups.length &&
                        followups.length > 0
                      }
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                  <TableHead className="font-semibold">SL</TableHead>
                  <TableHead className="font-semibold">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      Schedule Date
                    </div>
                  </TableHead>
                  <TableHead className="font-semibold">
                    <div className="flex items-center gap-1">
                      <User className="h-4 w-4" />
                      Customer
                    </div>
                  </TableHead>
                  <TableHead className="font-semibold">
                    <div className="flex items-center gap-1">
                      <Phone className="h-4 w-4" />
                      Mobile Number
                    </div>
                  </TableHead>
                  <TableHead className="font-semibold">
                    <div className="flex items-center gap-1">
                      <Package className="h-4 w-4" />
                      Courier History
                    </div>
                  </TableHead>
                  <TableHead className="font-semibold">
                    <div className="flex items-center gap-1">
                      <StickyNote className="h-4 w-4" />
                      Notes
                    </div>
                  </TableHead>
                  <TableHead className="font-semibold">
                    <div className="flex items-center gap-1">
                      <MessageSquare className="h-4 w-4" />
                      Customer Notes
                    </div>
                  </TableHead>
                  <TableHead className="font-semibold">
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      Status
                    </div>
                  </TableHead>
                  {/* <TableHead className="font-semibold">
                    <div className="flex items-center gap-1">
                      <Tag className="h-4 w-4" />
                      Tag
                    </div>
                  </TableHead> */}
                  <TableHead className="font-semibold">
                    <div className="flex items-center gap-1">
                      <Package className="h-4 w-4" />
                      Order Product
                    </div>
                  </TableHead>
                  <TableHead className="font-semibold">
                    <div className="flex items-center gap-1">
                      <Send className="h-4 w-4" />
                      SMS Status
                    </div>
                  </TableHead>
                  <TableHead className="font-semibold">
                    <div className="flex items-center gap-1">
                      <User className="h-4 w-4" />
                      Assigned
                    </div>
                  </TableHead>
                  <TableHead className="font-semibold">
                    <div className="flex items-center gap-1">
                      <Package className="h-4 w-4" />
                      Order Ref
                    </div>
                  </TableHead>
                  <TableHead className="font-semibold">
                    <div className="flex items-center gap-1">
                      <FileText className="h-4 w-4" />
                      Type
                    </div>
                  </TableHead>
                  <TableHead className="font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {followups.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={16}
                      className="text-center py-8 text-gray-500"
                    >
                      No data available in table
                    </TableCell>
                  </TableRow>
                ) : (
                  followups.map((followup, index) => (
                    <TableRow key={followup._id} className="hover:bg-muted/50">
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.includes(followup._id)}
                          onCheckedChange={(checked) =>
                            handleSelectOne(followup._id, checked as boolean)
                          }
                        />
                      </TableCell>
                      <TableCell>
                        {(pagination.currentPage - 1) *
                          pagination.itemsPerPage +
                          index +
                          1}
                      </TableCell>
                      <TableCell className="text-sm">
                        {format(
                          new Date(followup.schedule_date),
                          "MMM dd, yyyy"
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        {typeof followup.customer_id === "object"
                          ? followup.customer_id.name
                          : "N/A"}
                      </TableCell>
                      <TableCell>{followup.phone}</TableCell>
                      <TableCell>
                        <CourierHistoryDisplay
                          phone={
                            typeof followup.customer_id === "object"
                              ? followup.customer_id.phone
                              : followup.phone
                          }
                        />
                      </TableCell>
                      <TableCell className="max-w-[200px]">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 truncate">
                            {followup.notes && followup.notes.length > 0
                              ? followup.notes[followup.notes.length - 1].text
                              : "-"}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() =>
                              handleOpenNotesDialog(
                                followup._id,
                                followup.notes || []
                              )
                            }
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-between gap-2">
                          <div className="max-w-[180px] truncate">
                            {followup.customer_notes &&
                            followup.customer_notes.length > 0
                              ? followup.customer_notes[
                                  followup.customer_notes.length - 1
                                ].text
                              : "-"}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() =>
                              handleOpenCustomerNotesDialog(
                                followup._id,
                                followup.customer_notes || []
                              )
                            }
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={STATUS_COLORS[followup.status]}
                          >
                            {followup.status.charAt(0).toUpperCase() +
                              followup.status.slice(1)}
                          </Badge>
                          {followup.status === "listed" && (
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 hover:bg-green-50 hover:text-green-600"
                                onClick={() =>
                                  handleStatusChange(followup._id, "done")
                                }
                                title="Mark as Done"
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 hover:bg-red-50 hover:text-red-600"
                                onClick={() =>
                                  handleStatusChange(followup._id, "negative")
                                }
                                title="Mark as Negative"
                              >
                                <XCircle className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      {/* <TableCell>
                        {followup.tag && typeof followup.tag === "object" ? (
                          <Badge variant="secondary">{followup.tag.name}</Badge>
                        ) : (
                          "-"
                        )}
                      </TableCell> */}
                      <TableCell className="max-w-[250px]">
                        {followup.order_items &&
                        followup.order_items.length > 0 ? (
                          <div className="space-y-1">
                            {followup.order_items.map((item: any) => (
                              <div
                                key={item._id}
                                className="text-sm flex items-center gap-2"
                              >
                                {item.product_variant_id?.product_id
                                  ?.images?.[0] && (
                                  <img
                                    src={
                                      getFullUrl(
                                        item.product_variant_id.product_id
                                          .images[0]
                                      ) || "/placeholder.jpg"
                                    }
                                    alt={
                                      item.product_variant_id.product_id
                                        .title || "Product"
                                    }
                                    className="w-8 h-8 object-cover rounded"
                                  />
                                )}
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium truncate">
                                    {item.product_variant_id?.product_id
                                      ?.title || "Unknown Product"}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    Qty: {item.quantity} × ৳
                                    {item.unit_price?.toLocaleString()}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell>
                        {followup.sms_status ? (
                          <Badge
                            variant="outline"
                            className={SMS_STATUS_COLORS[followup.sms_status]}
                          >
                            {followup.sms_status.charAt(0).toUpperCase() +
                              followup.sms_status.slice(1)}
                          </Badge>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell>
                        {followup.assigned_to &&
                        typeof followup.assigned_to === "object"
                          ? followup.assigned_to.name
                          : "-"}
                      </TableCell>
                      {/* Order Reference Cell */}
                      <TableCell>
                        {followup.order_id ? (
                          <a
                            href={`/admin/order-management/${followup.order_id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 hover:underline text-sm font-medium"
                          >
                            View Order
                          </a>
                        ) : (
                          <span className="text-gray-400 text-sm">No order</span>
                        )}
                      </TableCell>
                      {/* Type Indicators Cell */}
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {followup.is_birthday_followup && (
                            <Badge
                              className="bg-purple-100 text-purple-700 border-purple-200 text-xs"
                              title="Birthday Follow-up"
                            >
                              <Cake className="h-3 w-3 mr-1" />
                              Birthday
                            </Badge>
                          )}
                          {followup.skip_followup && (
                            <Badge
                              className="bg-gray-100 text-gray-700 border-gray-200 text-xs"
                              title="Skipped Follow-up"
                            >
                              <Ban className="h-3 w-3 mr-1" />
                              Skipped
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      {/* Actions Cell */}
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {/* Details Button */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 hover:bg-blue-50 hover:text-blue-600"
                            onClick={() => handleOpenDetailsModal(followup._id)}
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {/* Skip/Restore Button */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`h-7 w-7 p-0 ${
                              followup.skip_followup
                                ? "hover:bg-green-50 hover:text-green-600"
                                : "hover:bg-red-50 hover:text-red-600"
                            }`}
                            onClick={() =>
                              handleOpenSkipModal(
                                followup._id,
                                typeof followup.customer_id === "object"
                                  ? followup.customer_id.name
                                  : "Unknown",
                                followup.skip_followup || false,
                                followup.skip_reason
                              )
                            }
                            title={
                              followup.skip_followup
                                ? "Restore Follow-up"
                                : "Skip Follow-up"
                            }
                          >
                            {followup.skip_followup ? (
                              <Check className="h-4 w-4" />
                            ) : (
                              <Ban className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="mt-4">
            <Pagination
              pagination={{
                page: pagination.currentPage,
                limit: pagination.itemsPerPage,
                total: pagination.totalItems,
                totalPages: pagination.totalPages,
              }}
              currentPage={pagination.currentPage}
              updateQuery={(key: string, value: string) => {
                if (key === "page") {
                  onFiltersChange({ ...filters, page: parseInt(value) });
                }
              }}
            />
          </div>

          {/* Bottom Actions */}
          <div className="mt-6 flex items-center gap-4 flex-wrap">
            <Button
              onClick={() => setIsBulkFollowupModalOpen(true)}
              className="gap-2 bg-green-600 hover:bg-green-700"
            >
              <Plus className="h-4 w-4" />
              Bulk Create Follow-ups
            </Button>
            <Button
              onClick={handleSendSMS}
              disabled={selectedIds.length === 0}
              className="gap-2 bg-teal-600 hover:bg-teal-700"
            >
              <Send className="h-4 w-4" />
              Send SMS
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="gap-2">
                  <Download className="h-4 w-4" />
                  Export Data
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Export Format</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={exportToCSV}
                  className="cursor-pointer"
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Export to CSV
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={exportToExcel}
                  className="cursor-pointer"
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Export to Excel
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <span className="text-sm font-medium">
              {selectedIds.length} Selected
            </span>
          </div>

          {/* Transfer Section */}
          <div className="mt-6 border-t pt-6">
            <Label className="text-sm font-medium mb-2 block">
              Transfer To*
            </Label>
            <div className="flex items-center gap-3">
              <Select
                value={transferEmployee}
                onValueChange={setTransferEmployee}
              >
                <SelectTrigger className="w-64">
                  <SelectValue placeholder="Search Employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((employee) => (
                    <SelectItem key={employee.value} value={employee.value}>
                      {employee.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                onClick={handleTransfer}
                disabled={selectedIds.length === 0 || !transferEmployee}
                className="bg-teal-600 hover:bg-teal-700"
              >
                Transfer Selected
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SMS Dialog Modal */}
      <Dialog open={isSMSDialogOpen} onOpenChange={handleCloseSMSDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Send Message to Customers</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Selected Recipients Info */}
            <div>
              <Label className="text-sm font-medium">Recipients</Label>
              <div className="mt-1 p-3 bg-gray-50 rounded-md">
                <div className="text-sm">
                  <span className="font-medium">
                    {selectedIds.length} customer(s) selected
                  </span>
                </div>
              </div>
            </div>

            {/* Message Input */}
            <div>
              <Label htmlFor="sms-message" className="text-sm font-medium">
                Message
              </Label>
              <Textarea
                id="sms-message"
                placeholder="Enter your message here..."
                value={smsMessage}
                onChange={(e) => setSmsMessage(e.target.value)}
                className="mt-1 min-h-[100px] resize-none"
                disabled={isSendingSMS}
                maxLength={1000}
              />
              <div className="mt-1 flex justify-between text-xs text-gray-500">
                <span>{smsMessage.length} characters</span>
                {smsMessage.length > 160 && (
                  <span className="text-amber-600">
                    SMS: Long - may split into multiple messages
                  </span>
                )}
              </div>
            </div>

            {/* Channel information */}
            <div className="text-xs text-gray-500 p-2 bg-blue-50 rounded-md">
              <p>
                <strong>Note:</strong> SMS messages are limited to 160
                characters. Longer messages will be split into multiple parts.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4">
              <Button
                variant="outline"
                onClick={handleCloseSMSDialog}
                disabled={isSendingSMS}
              >
                Cancel
              </Button>

              {/* SMS Button */}
              <Button
                onClick={handleConfirmSendSMS}
                disabled={isSendingSMS || !smsMessage.trim()}
                className="min-w-[100px]"
              >
                {isSendingSMS ? (
                  <>
                    <span className="animate-pulse">⏳</span>
                    Sending...
                  </>
                ) : (
                  <>
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Send SMS
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Notes Dialog Modal */}
      <Dialog open={isNotesDialogOpen} onOpenChange={handleCloseNotesDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Follow-up Notes</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Existing Notes */}
            {viewingNotes.length > 0 && (
              <div className="space-y-3">
                <Label className="text-sm font-medium">Previous Notes</Label>
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {viewingNotes.map((note, index) => (
                    <div
                      key={index}
                      className="p-3 bg-gray-50 rounded-md border border-gray-200"
                    >
                      <p className="text-sm text-gray-700">{note.text}</p>
                      <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                        <span>
                          {note.added_at
                            ? format(
                                new Date(note.added_at),
                                "MMM dd, yyyy 'at' hh:mm a"
                              )
                            : "N/A"}
                        </span>
                        {note.added_by && typeof note.added_by === "object" && (
                          <>
                            <span>•</span>
                            <span>
                              By:{" "}
                              {note.added_by.name ||
                                note.added_by.email ||
                                "Unknown"}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Add New Note */}
            <div>
              <Label htmlFor="new-note" className="text-sm font-medium">
                Add New Note
              </Label>
              <Textarea
                id="new-note"
                placeholder="Enter your note here..."
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                className="mt-1 min-h-[100px] resize-none"
                disabled={isAddingNote}
              />
              <div className="mt-1 text-xs text-gray-500">
                <span>{newNote.length} characters</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4">
              <Button
                variant="outline"
                onClick={handleCloseNotesDialog}
                disabled={isAddingNote}
              >
                Cancel
              </Button>

              <Button
                onClick={handleAddNote}
                disabled={isAddingNote || !newNote.trim()}
                className="min-w-[100px]"
              >
                {isAddingNote ? (
                  <>
                    <span className="animate-pulse">⏳</span>
                    Adding...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Note
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Customer Notes Dialog */}
      <Dialog
        open={isCustomerNotesDialogOpen}
        onOpenChange={handleCloseCustomerNotesDialog}
      >
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Customer Notes
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Existing Customer Notes */}
            {viewingCustomerNotes.length > 0 && (
              <div className="space-y-3">
                <Label className="text-sm font-medium">
                  Previous Customer Notes
                </Label>
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {viewingCustomerNotes.map((note, index) => (
                    <div
                      key={index}
                      className="p-3 bg-blue-50 rounded-md border border-blue-200"
                    >
                      <p className="text-sm text-gray-700">{note.text}</p>
                      <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                        <span>
                          {note.added_at
                            ? format(
                                new Date(note.added_at),
                                "MMM dd, yyyy 'at' hh:mm a"
                              )
                            : "N/A"}
                        </span>
                        {note.added_by && typeof note.added_by === "object" && (
                          <>
                            <span>•</span>
                            <span>
                              By:{" "}
                              {note.added_by.name ||
                                note.added_by.email ||
                                "Unknown"}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Add New Customer Note */}
            <div>
              <Label
                htmlFor="new-customer-note"
                className="text-sm font-medium"
              >
                Add New Customer Note
              </Label>
              <Textarea
                id="new-customer-note"
                placeholder="Enter customer note here..."
                value={newCustomerNote}
                onChange={(e) => setNewCustomerNote(e.target.value)}
                className="mt-1 min-h-[100px] resize-none"
                disabled={isAddingCustomerNote}
              />
              <div className="mt-1 text-xs text-gray-500">
                <span>{newCustomerNote.length} characters</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4">
              <Button
                variant="outline"
                onClick={handleCloseCustomerNotesDialog}
                disabled={isAddingCustomerNote}
              >
                Cancel
              </Button>

              <Button
                onClick={handleAddCustomerNote}
                disabled={isAddingCustomerNote || !newCustomerNote.trim()}
                className="min-w-[100px]"
              >
                {isAddingCustomerNote ? (
                  <>
                    <span className="animate-pulse">⏳</span>
                    Adding...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Customer Note
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Bulk Follow-up Modal */}
      <BulkFollowupModal
        isOpen={isBulkFollowupModalOpen}
        onClose={() => setIsBulkFollowupModalOpen(false)}
      />

      {/* Skip Follow-up Modal */}
      <SkipFollowupModal
        isOpen={isSkipModalOpen}
        onClose={handleCloseSkipModal}
        followupId={skipFollowupData.id}
        customerName={skipFollowupData.customerName}
        isSkipped={skipFollowupData.isSkipped}
        currentSkipReason={skipFollowupData.skipReason}
        onSkipComplete={handleSkipComplete}
      />

      {/* Follow-up Details Modal */}
      <FollowupDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={handleCloseDetailsModal}
        followupId={detailsFollowupId}
      />
    </div>
  );
}
