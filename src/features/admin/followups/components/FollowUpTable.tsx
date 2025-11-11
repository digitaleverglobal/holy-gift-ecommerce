"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  X,
  Download,
  Send,
  Calendar,
  Clock,
  Package,
  User,
  Tag,
  Phone,
  StickyNote,
  MessageSquare,
} from "lucide-react";
import { IFollowUp, IFollowUpFilters, IPaginationData } from "../types";
import { format } from "date-fns";
import Pagination from "@/components/Shared/Pagination";
import { toast } from "sonner";

interface FollowUpTableProps {
  followups: IFollowUp[];
  filters: IFollowUpFilters;
  pagination: IPaginationData;
  onFiltersChange: (filters: IFollowUpFilters) => void;
  onSendSMS: (selectedIds: string[]) => void;
  onTransfer: (selectedIds: string[], employeeId: string) => void;
  employees: { label: string; value: string }[];
  products: { label: string; value: string }[];
  tags: { label: string; value: string }[];
}

const STATUS_COLORS = {
  listed: "bg-blue-100 text-blue-700 border-blue-200",
  pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
  completed: "bg-green-100 text-green-700 border-green-200",
  cancelled: "bg-red-100 text-red-700 border-red-200",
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
  onSendSMS,
  onTransfer,
  employees,
  products,
  tags,
}: FollowUpTableProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [transferEmployee, setTransferEmployee] = useState("");
  const [dateRange, setDateRange] = useState({
    from: filters.followup_date_from || "",
    to: filters.followup_date_to || "",
  });
  const [noNoteAdded, setNoNoteAdded] = useState(false);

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
    });
  };

  const handleExport = async () => {
    try {
      toast.info("Preparing export...");

      // Import exportFollowups dynamically
      const { exportFollowups } = await import("../server/exportFollowups");

      // Call export with current filters
      const result = await exportFollowups(filters);

      if (result.success && result.data) {
        // Convert data to CSV format
        const csvData = convertToCSV(result.data.followups);

        // Create blob and download
        const blob = new Blob([csvData], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `followups_export_${format(
          new Date(),
          "yyyy-MM-dd_HH-mm"
        )}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        toast.success("Export completed successfully");
      } else {
        toast.error(result.error || "Failed to export data");
      }
    } catch (error) {
      console.error("Error exporting data:", error);
      toast.error("Failed to export data");
    }
  };

  // Helper function to convert JSON to CSV
  const convertToCSV = (data: any[]) => {
    if (data.length === 0) return "";

    // Get headers
    const headers = Object.keys(data[0]);

    // Create CSV rows
    const csvRows = [
      // Header row
      headers.join(","),
      // Data rows
      ...data.map((row) =>
        headers
          .map((header) => {
            const value = row[header];
            // Escape quotes and wrap in quotes if contains comma
            const escaped = String(value).replace(/"/g, '""');
            return escaped.includes(",") ? `"${escaped}"` : escaped;
          })
          .join(",")
      ),
    ];

    return csvRows.join("\n");
  };

  const handleSendSMS = () => {
    if (selectedIds.length === 0) {
      alert("Please select at least one followup");
      return;
    }
    onSendSMS(selectedIds);
  };

  const handleTransfer = () => {
    if (selectedIds.length === 0) {
      alert("Please select at least one followup");
      return;
    }
    if (!transferEmployee) {
      alert("Please select an employee to transfer to");
      return;
    }
    onTransfer(selectedIds, transferEmployee);
    setTransferEmployee("");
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
              <div className="flex items-center space-x-2 mt-2">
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
              </div>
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
                <SelectTrigger>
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
                value={filters.status || "listed"}
                onValueChange={(value) =>
                  onFiltersChange({ ...filters, status: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Listed" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="listed">Listed</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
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
                value={filters.product || ""}
                onValueChange={(value) =>
                  onFiltersChange({ ...filters, product: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Search Product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.value} value={product.value}>
                      {product.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Employee */}
            <div className="space-y-2">
              <Label htmlFor="employee" className="text-sm font-medium">
                Employee
              </Label>
              <Select
                value={filters.employee || ""}
                onValueChange={(value) =>
                  onFiltersChange({ ...filters, employee: value })
                }
              >
                <SelectTrigger>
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
            </div>

            {/* Tag */}
            <div className="space-y-2">
              <Label htmlFor="tag" className="text-sm font-medium">
                Tag
              </Label>
              <Select
                value={filters.tag || ""}
                onValueChange={(value) =>
                  onFiltersChange({ ...filters, tag: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Tag" />
                </SelectTrigger>
                <SelectContent>
                  {tags.map((tag) => (
                    <SelectItem key={tag.value} value={tag.value}>
                      {tag.label}
                    </SelectItem>
                  ))}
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
            <Button
              variant="outline"
              onClick={handleExport}
              className="gap-2 bg-teal-600 text-white hover:bg-teal-700 hover:text-white"
            >
              <Download className="h-4 w-4" />
              Export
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
                  <TableHead className="font-semibold">
                    <div className="flex items-center gap-1">
                      <Tag className="h-4 w-4" />
                      Tag
                    </div>
                  </TableHead>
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
                </TableRow>
              </TableHeader>
              <TableBody>
                {followups.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={12}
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
                      <TableCell className="max-w-[200px] truncate">
                        {followup.notes && followup.notes.length > 0
                          ? followup.notes[followup.notes.length - 1].text
                          : "-"}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {followup.customer_notes &&
                        followup.customer_notes.length > 0
                          ? followup.customer_notes[
                              followup.customer_notes.length - 1
                            ].text
                          : "-"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={STATUS_COLORS[followup.status]}
                        >
                          {followup.status.charAt(0).toUpperCase() +
                            followup.status.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {followup.tag && typeof followup.tag === "object" ? (
                          <Badge variant="secondary">{followup.tag.name}</Badge>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell>
                        {followup.order_items && followup.order_items.length > 0
                          ? followup.order_items.length
                          : "-"}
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
          <div className="mt-6 flex items-center gap-4">
            <Button
              onClick={handleSendSMS}
              disabled={selectedIds.length === 0}
              className="gap-2 bg-teal-600 hover:bg-teal-700"
            >
              <Send className="h-4 w-4" />
              Send SMS
            </Button>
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
    </div>
  );
}
