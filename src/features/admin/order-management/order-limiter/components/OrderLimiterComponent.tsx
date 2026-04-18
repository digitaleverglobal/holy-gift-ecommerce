"use client";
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
  VisibilityState,
} from "@tanstack/react-table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  ChevronDown,
  MoreHorizontal,
  Shield,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ICustomerDoc } from "@/features/admin/customer/types/customerType";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { ManualBlockModal } from "./ManualBlockModal";
import Pagination from "@/components/Shared/Pagination";
import { useRouter, useSearchParams } from "next/navigation";

interface OrderLimiterComponentProps {
  blockedCustomers: ICustomerDoc[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  currentPage: number;
}

const BlockedCustomersComponent = ({
  blockedCustomers,
  pagination,
  currentPage,
}: OrderLimiterComponentProps) => {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchValue, setSearchValue] = useState("");
  const timeoutRef = useRef<NodeJS.Timeout>(null);

  const updateQuery = useCallback(
    (key: string, value: string | null | undefined) => {
      console.log("Updating query:", key, value);

      const params = new URLSearchParams(searchParams.toString());

      if (!value || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }

      if (key !== "page") {
        params.delete("page");
      }

      const newUrl = `?${params.toString()}`;
      console.log("New URL:", newUrl);

      startTransition(() => {
        router.push(newUrl, { scroll: false });
      });
    },
    [searchParams, router]
  );

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchValue(value);

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        updateQuery("searchTerm", value || null);
      }, 500);
    },
    [updateQuery]
  );

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleUnblock = async (customer: ICustomerDoc) => {
    try {
      const response = await fetch(`/api/admin/block-status/${customer._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "none",
          reason: "Manually unblocked by admin",
        }),
      });

      if (response.ok) {
        toast.success("Customer Unblocked", {
          description: `${customer.name} has been unblocked successfully.`,
        });
        router.refresh();
      } else {
        throw new Error("Failed to unblock customer");
      }
    } catch (error) {
      toast.error("Failed to unblock customer", {
        description: "Please try again.",
      });
    }
  };

  const handleBlockPermanently = async (customer: ICustomerDoc) => {
    try {
      const response = await fetch(`/api/admin/block-status/${customer._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "permanent",
          reason: "Permanently blocked by admin",
        }),
      });

      if (response.ok) {
        toast.success("Customer Blocked Permanently", {
          description: `${customer.name} has been permanently blocked.`,
        });
        router.refresh();
      } else {
        throw new Error("Failed to block customer permanently");
      }
    } catch (error) {
      toast.error("Failed to block customer permanently", {
        description: "Please try again.",
      });
    }
  };

  const handleWhitelist = async (customer: ICustomerDoc) => {
    try {
      const response = await fetch(`/api/admin/block-status/${customer._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "whitelisted",
          reason: "Added to whitelist by admin",
        }),
      });

      if (response.ok) {
        toast.success("Customer Whitelisted", {
          description: `${customer.name} has been added to whitelist.`,
        });
        router.refresh();
      } else {
        throw new Error("Failed to whitelist customer");
      }
    } catch (error) {
      toast.error("Failed to whitelist customer", {
        description: "Please try again.",
      });
    }
  };

  // Updated columns - Added Blocked At and Unblock At columns
  const columns: ColumnDef<ICustomerDoc>[] = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => (
        <div className="font-medium">{row.getValue("name")}</div>
      ),
    },
    {
      accessorKey: "block_info.device_id",
      header: "Device ID",
      cell: ({ row }) => (
        <div
          className="font-mono text-sm max-w-[200px] truncate"
          title={row.original.block_info?.device_id}
        >
          {row.original.block_info?.device_id || "N/A"}
        </div>
      ),
    },
    {
      accessorKey: "block_info.ip_address",
      header: "IP Address",
      cell: ({ row }) => (
        <div className="font-mono text-sm">
          {row.original.block_info?.ip_address || "N/A"}
        </div>
      ),
    },
    {
      accessorKey: "phone",
      header: "Phone Number",
      cell: ({ row }) => (
        <div className="font-mono">{row.getValue("phone")}</div>
      ),
    },
    {
      accessorKey: "block_info.status",
      header: "Block Status",
      cell: ({ row }) => {
        const blockStatus = row.original.block_info?.status || "none";
        const getStatusStyle = (status: string) => {
          switch (status) {
            case "auto_blocked":
              return "bg-orange-100 text-orange-800 border-orange-200";
            case "manually_blocked":
              return "bg-red-100 text-red-800 border-red-200";
            case "permanent":
              return "bg-purple-100 text-purple-800 border-purple-200";
            case "whitelisted":
              return "bg-green-100 text-green-800 border-green-200";
            default:
              return "bg-gray-100 text-gray-800 border-gray-200";
          }
        };

        return (
          <span
            className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusStyle(
              blockStatus
            )}`}
          >
            {blockStatus.replace(/_/g, " ")}
          </span>
        );
      },
    },
    {
      accessorKey: "block_info.blocked_at",
      header: "Blocked At",
      cell: ({ row }) => {
        const blockedAt = row.original.block_info?.blocked_at;
        if (!blockedAt) return <div className="text-gray-400 text-sm">N/A</div>;

        return (
          <div className="text-sm">
            {new Date(blockedAt).toLocaleString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        );
      },
    },
    {
      accessorKey: "block_info.unblock_at",
      header: "Unblock At",
      cell: ({ row }) => {
        const unblockAt = row.original.block_info?.unblock_at;
        if (!unblockAt) return <div className="text-gray-400 text-sm">N/A</div>;

        const unblockDate = new Date(unblockAt);
        const now = new Date();
        const isExpired = now >= unblockDate;

        return (
          <div
            className={`text-sm ${
              isExpired ? "text-green-600 font-medium" : "text-orange-600"
            }`}
          >
            {unblockDate.toLocaleString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
            {isExpired && <span className="ml-1">(Expired)</span>}
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      enableHiding: false,
      cell: ({ row }) => {
        const customer = row.original;
        const currentBlockStatus = customer.block_info?.status || "none";

        const handleUnblockWithConfirmation = async (
          customer: ICustomerDoc
        ) => {
          // const isPermanent = customer.block_info?.status === "permanent";

          // if (isPermanent) {
          //   const confirmed = window.confirm(
          //     `⚠️ This customer is PERMANENTLY blocked. Are you sure you want to unblock ${customer.name}?`
          //   );
          //   if (!confirmed) return;
          // }

          await handleUnblock(customer);
        };

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Block Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />

              {/* Show unblock for all blocked statuses including permanent */}
              {currentBlockStatus !== "none" &&
                currentBlockStatus !== "whitelisted" && (
                  <DropdownMenuItem
                    onClick={() => handleUnblockWithConfirmation(customer)}
                    className="text-green-600 focus:text-green-600"
                  >
                    <ShieldOff className="h-4 w-4 mr-2" />
                    {currentBlockStatus === "permanent"
                      ? "Unblock (Permanent)"
                      : "Unblock Customer"}
                  </DropdownMenuItem>
                )}

              {/* Show block permanently only if not already permanent */}
              {currentBlockStatus !== "permanent" &&
                currentBlockStatus !== "none" && (
                  <DropdownMenuItem
                    onClick={() => handleBlockPermanently(customer)}
                    className="text-red-600 focus:text-red-600"
                  >
                    <Shield className="h-4 w-4 mr-2" />
                    Block Permanently
                  </DropdownMenuItem>
                )}

              {/* Show whitelist for all except whitelisted */}
              {currentBlockStatus !== "whitelisted" &&
                currentBlockStatus !== "none" && (
                  <DropdownMenuItem
                    onClick={() => handleWhitelist(customer)}
                    className="text-blue-600 focus:text-blue-600"
                  >
                    <ShieldCheck className="h-4 w-4 mr-2" />
                    Add to Whitelist
                  </DropdownMenuItem>
                )}

              {currentBlockStatus === "none" && (
                <div className="px-2 py-1.5 text-sm text-gray-500">
                  No actions available
                </div>
              )}

              <DropdownMenuSeparator />
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState({});

  const table = useReactTable({
    data: blockedCustomers,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  });

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Blocked Customers
          </h1>
          <p className="text-gray-600">
            Manage customer block status and whitelist
          </p>
        </div>
        <ManualBlockModal onSuccess={() => router.refresh()} />
      </div>

      <div className="flex items-center gap-3 py-4">
        {/* 🔍 Search Filter */}
        <Input
          placeholder="Search by name or phone..."
          value={searchValue}
          onChange={(event) => {
            const value = event.target.value;
            handleSearchChange(value);
            table.getColumn("name")?.setFilterValue(value);
          }}
          className="max-w-sm"
        />

        {/* 🧩 Block Status Filter (using shadcn Select) */}
        <Select
          onValueChange={(value) =>
            updateQuery("blockStatus", value === "all" ? null : value)
          }
          defaultValue={searchParams.get("blockStatus") || "all"}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="auto_blocked">Auto Blocked</SelectItem>
            <SelectItem value="manually_blocked">Manually Blocked</SelectItem>
            <SelectItem value="permanent">Permanent</SelectItem>
          </SelectContent>
        </Select>

        {/* 🧭 Columns Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="ml-auto">
              Columns <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {table
              .getAllColumns()
              .filter((column) => column.getCanHide())
              .map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  className="capitalize"
                  checked={column.getIsVisible()}
                  onCheckedChange={(value) => column.toggleVisibility(!!value)}
                >
                  {column.id}
                </DropdownMenuCheckboxItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  No blocked customers found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Pagination
        pagination={pagination}
        currentPage={currentPage}
        updateQuery={updateQuery}
      />
    </div>
  );
};

export default BlockedCustomersComponent;
