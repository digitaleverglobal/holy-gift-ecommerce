"use client";

import React, { useState, useCallback, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  Trash2,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Wifi,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { blockedEntryApi } from "../lib/blockedEntryApi";
import {
  BlockedEntryTableData,
  BlockedEntryFilters,
  BLOCKED_ENTRY_TYPES,
} from "../types/blockedEntryTypes";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";

interface BlockedEntryTableProps {
  data: BlockedEntryTableData[];
  loading: boolean;
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    limit: number;
  };
  filters: BlockedEntryFilters;
  onFiltersChange: (filters: BlockedEntryFilters) => void;
  onRefresh: () => void;
}

const ITEMS_PER_PAGE_OPTIONS = [10, 25, 50, 100];

export default function BlockedEntryTable({
  data,
  loading,
  pagination,
  filters,
  onFiltersChange,
  onRefresh,
}: BlockedEntryTableProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Handle search input
  const handleSearch = useCallback(
    (value: string) => {
      onFiltersChange({
        ...filters,
        search: value || undefined,
        page: 1, // Reset to first page
      });
    },
    [filters, onFiltersChange]
  );

  // Handle type filter
  const handleTypeFilter = useCallback(
    (value: string) => {
      onFiltersChange({
        ...filters,
        type: value === "all" ? undefined : (value as "ip" | "mobile"),
        page: 1,
      });
    },
    [filters, onFiltersChange]
  );

  // Handle pagination
  const handlePageChange = useCallback(
    (page: number) => {
      onFiltersChange({ ...filters, page });
    },
    [filters, onFiltersChange]
  );

  // Handle items per page change
  const handleLimitChange = useCallback(
    (limit: number) => {
      onFiltersChange({ ...filters, limit, page: 1 });
    },
    [filters, onFiltersChange]
  );

  // Handle sorting
  const handleSort = useCallback(
    (sortBy: string) => {
      const newSortOrder =
        filters.sortBy === sortBy && filters.sortOrder === "desc"
          ? "asc"
          : "desc";
      onFiltersChange({
        ...filters,
        sortBy: sortBy as any,
        sortOrder: newSortOrder,
      });
    },
    [filters, onFiltersChange]
  );

  // Handle delete
  const handleDelete = useCallback(
    async (id: string, type: string, value: string) => {
      setDeletingId(id);
      try {
        const result = await blockedEntryApi.delete(id);
        if (result.success) {
          toast.success(
            `${
              type === "ip" ? "IP address" : "Mobile number"
            } unblocked successfully`
          );
          onRefresh();
        } else {
          toast.error(result.message || "Failed to unblock entry");
        }
      } catch (error: any) {
        toast.error(error.response?.data?.message || "Failed to unblock entry");
      } finally {
        setDeletingId(null);
      }
    },
    [onRefresh]
  );

  // Format date
  const formatDate = useCallback((date: Date | string) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }, []);

  // Get type icon
  const getTypeIcon = useCallback((type: string) => {
    return type === "ip" ? (
      <Wifi className="h-4 w-4" />
    ) : (
      <Smartphone className="h-4 w-4" />
    );
  }, []);

  // Pagination info
  const paginationInfo = useMemo(() => {
    const start = (pagination.currentPage - 1) * pagination.limit + 1;
    const end = Math.min(
      pagination.currentPage * pagination.limit,
      pagination.totalItems
    );
    return `Showing ${start} to ${end} of ${pagination.totalItems} entries`;
  }, [pagination]);

  return (
    <Card className="gap-0">
      <CardHeader>
        {/* <CardTitle>IP & Mobile Block List</CardTitle>
        <CardDescription>
          Manage blocked IP addresses and mobile numbers
        </CardDescription> */}
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search IP or mobile number..."
                value={filters.search || ""}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Select
            value={filters.type || "all"}
            onValueChange={handleTypeFilter}
          >
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {BLOCKED_ENTRY_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort("type")}
                    className="h-auto p-0 font-semibold"
                  >
                    Type
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort("value")}
                    className="h-auto p-0 font-semibold"
                  >
                    IP/Mobile
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>Note</TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort("createdAt")}
                    className="h-auto p-0 font-semibold"
                  >
                    Added Date
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>Added By</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                // Loading skeletons
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <Skeleton className="h-6 w-20" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-6 w-32" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-6 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-6 w-28" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-6 w-20" />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        <Skeleton className="h-8 w-8" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <div className="text-4xl">🚫</div>
                      <p>No blocked entries found</p>
                      {filters.search && (
                        <p className="text-sm">
                          Try adjusting your search criteria
                        </p>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                data.map((entry) => (
                  <TableRow key={entry._id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getTypeIcon(entry.type)}
                        <Badge
                          variant={
                            entry.type === "ip" ? "default" : "secondary"
                          }
                        >
                          {entry.type === "ip" ? "IP Address" : "Mobile Number"}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono">{entry.value}</TableCell>
                    <TableCell>
                      {entry.note ? (
                        <span className="text-sm">{entry.note}</span>
                      ) : (
                        <span className="text-muted-foreground text-sm">
                          No note
                        </span>
                      )}
                    </TableCell>
                    <TableCell>{formatDate(entry.createdAt)}</TableCell>
                    <TableCell>
                      {entry.createdBy?.name ||
                        entry.createdBy?.email ||
                        "Unknown"}
                    </TableCell>
                    <TableCell className="text-right">
                      <StrictUserPermissionsWrapper
                        permission={PERMISSIONS.OTHERS.IP_MOBILE_BLOCKED}
                      >
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              disabled={deletingId === entry._id}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Confirm Unblock
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to unblock this{" "}
                                {entry.type === "ip"
                                  ? "IP address"
                                  : "mobile number"}
                                ?
                                <br />
                                <strong className="font-mono">
                                  {entry.value}
                                </strong>
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() =>
                                  handleDelete(
                                    entry._id,
                                    entry.type,
                                    entry.value
                                  )
                                }
                                className="bg-destructive text-white hover:bg-destructive/90"
                              >
                                Unblock
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </StrictUserPermissionsWrapper>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {data.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>{paginationInfo}</span>
              <Select
                value={pagination.limit.toString()}
                onValueChange={(value) => handleLimitChange(Number(value))}
              >
                <SelectTrigger className="w-20 h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ITEMS_PER_PAGE_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option.toString()}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span>per page</span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.currentPage - 1)}
                disabled={pagination.currentPage <= 1}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>

              <div className="flex items-center gap-1">
                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                  .filter((page) => {
                    const current = pagination.currentPage;
                    return (
                      page === 1 ||
                      page === pagination.totalPages ||
                      (page >= current - 1 && page <= current + 1)
                    );
                  })
                  .map((page, index, array) => {
                    const prevPage = array[index - 1];
                    const showEllipsis = prevPage && page - prevPage > 1;

                    return (
                      <React.Fragment key={page}>
                        {showEllipsis && (
                          <span className="px-2 text-muted-foreground">
                            ...
                          </span>
                        )}
                        <Button
                          variant={
                            page === pagination.currentPage
                              ? "default"
                              : "outline"
                          }
                          size="sm"
                          onClick={() => handlePageChange(page)}
                          className="w-8 h-8 p-0"
                        >
                          {page}
                        </Button>
                      </React.Fragment>
                    );
                  })}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.currentPage + 1)}
                disabled={pagination.currentPage >= pagination.totalPages}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
