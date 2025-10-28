"use client"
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
} from "@tanstack/react-table"
import { ArrowUpDown, ChevronDown, MoreHorizontal, Shield, ShieldCheck, ShieldOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ICustomerDoc } from "@/features/admin/customer/types/customerType"
import { useCallback, useEffect, useRef, useState, useTransition } from "react"
import { toast } from "sonner"
import Pagination from "@/components/Shared/Pagination"
import { useRouter, useSearchParams } from "next/navigation"

  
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

const OrderLimiterComponent = ({ 
  blockedCustomers, 
  pagination, 
  currentPage, 
}: OrderLimiterComponentProps) => {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const searchParams = useSearchParams();
  // Add state for search input
  const [searchValue, setSearchValue] = useState("");
  const timeoutRef = useRef<NodeJS.Timeout>(null);
 const updateQuery = useCallback((key: string, value: string | null | undefined) => {
    console.log("Updating query:", key, value);
    
    const params = new URLSearchParams(searchParams.toString());
    
    if (!value || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }

    // Only reset to page 1 when changing filters (not when changing page)
    if (key !== "page") {
      params.delete("page"); // Reset to page 1 on filter change
    }

    const newUrl = `?${params.toString()}`;
    console.log("New URL:", newUrl);
    
    startTransition(() => {
      router.push(newUrl, { scroll: false });
    });
  }, [searchParams, router]);

  // Debounced search function
  const handleSearchChange = useCallback((value: string) => {
    setSearchValue(value);
    
    // Clear previous timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    // Set new timeout for debounced search
    timeoutRef.current = setTimeout(() => {
      updateQuery("searchTerm", value || null);
    }, 500); // 500ms delay
  }, [updateQuery]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);
  // Handle unblock action
  const handleUnblock = async (customer: ICustomerDoc) => {
    try {
      const response = await fetch(`/api/admin/block-status/${customer._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'none',
          reason: 'Manually unblocked by admin'
        }),
      });

      if (response.ok) {
        toast.success("Customer Unblocked", {
          description: `${customer.name} has been unblocked successfully.`,
        });
        // Refresh the page to reflect changes
        router.refresh();
      } else {
        throw new Error('Failed to unblock customer');
      }
    } catch (error) {
      toast.error("Failed to unblock customer", {
        description: "Please try again.",
      });
    }
  };

  // Handle permanent block action
  const handleBlockPermanently = async (customer: ICustomerDoc) => {
    try {
      const response = await fetch(`/api/admin/block-status/${customer._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'permanent',
          reason: 'Permanently blocked by admin'
        }),
      });

      if (response.ok) {
        toast.success("Customer Blocked Permanently", {
          description: `${customer.name} has been permanently blocked.`,
        });
        router.refresh();
      } else {
        throw new Error('Failed to block customer permanently');
      }
    } catch (error) {
      toast.error("Failed to block customer permanently", {
        description: "Please try again.",
      });
    }
  };

  // Handle whitelist action
  const handleWhitelist = async (customer: ICustomerDoc) => {
    try {
      const response = await fetch(`/api/admin/block-status/${customer._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'whitelisted',
          reason: 'Added to whitelist by admin'
        }),
      });

      if (response.ok) {
        toast.success("Customer Whitelisted", {
          description: `${customer.name} has been added to whitelist.`,
        });
        router.refresh();
      } else {
        throw new Error('Failed to whitelist customer');
      }
    } catch (error) {
      toast.error("Failed to whitelist customer", {
        description: "Please try again.",
      });
    }
  };

  // Define columns with proper accessor keys
  const columns: ColumnDef<ICustomerDoc>[] = [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => (
        <div className="font-medium">{row.getValue("name")}</div>
      ),
    },
    {
      accessorKey: "phone",
      header: "Phone",
      cell: ({ row }) => (
        <div className="font-mono">{row.getValue("phone")}</div>
      ),
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => (
        <div>{row.getValue("email") || "N/A"}</div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <div className="capitalize">{row.getValue("status")}</div>
      ),
    },
    {
      accessorKey: "block_info.status",
      header: "Block Status",
      cell: ({ row }) => {
        const blockStatus = row.original.block_info?.status || "none";
        const getStatusStyle = (status: string) => {
          switch (status) {
            case 'auto_blocked':
              return 'bg-orange-100 text-orange-800 border-orange-200';
            case 'manually_blocked':
              return 'bg-red-100 text-red-800 border-red-200';
            case 'permanent':
              return 'bg-purple-100 text-purple-800 border-purple-200';
            case 'whitelisted':
              return 'bg-green-100 text-green-800 border-green-200';
            default:
              return 'bg-gray-100 text-gray-800 border-gray-200';
          }
        };

        return (
          <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusStyle(blockStatus)}`}>
            {blockStatus.replace(/_/g, ' ')}
          </span>
        );
      },
    },
    {
      accessorKey: "block_info.reason",
      header: "Block Reason",
      cell: ({ row }) => (
        <div className="max-w-xs truncate">
          {row.original.block_info?.reason || "No reason provided"}
        </div>
      ),
    },
    {
      accessorKey: "block_info.blocked_at",
      header: "Blocked At",
      cell: ({ row }) => (
        <div className="text-sm">
          {row.original.block_info?.blocked_at 
            ? new Date(row.original.block_info.blocked_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })
            : "N/A"
          }
        </div>
      ),
    },
    {
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const customer = row.original;
        const currentBlockStatus = customer.block_info?.status || "none";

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
              
              {/* Unblock Option - only show if not already unblocked */}
              {currentBlockStatus !== "none" && (
                <DropdownMenuItem 
                  onClick={() => handleUnblock(customer)}
                  className="text-green-600 focus:text-green-600"
                >
                  <ShieldOff className="h-4 w-4 mr-2" />
                  Unblock Customer
                </DropdownMenuItem>
              )}

              {/* Block Permanently Option - only show if not already permanent */}
              {currentBlockStatus !== "permanent" && (
                <DropdownMenuItem 
                  onClick={() => handleBlockPermanently(customer)}
                  className="text-red-600 focus:text-red-600"
                >
                  <Shield className="h-4 w-4 mr-2" />
                  Block Permanently
                </DropdownMenuItem>
              )}

              {/* Whitelist Option - only show if not already whitelisted */}
              {currentBlockStatus !== "whitelisted" && (
                <DropdownMenuItem 
                  onClick={() => handleWhitelist(customer)}
                  className="text-blue-600 focus:text-blue-600"
                >
                  <ShieldCheck className="h-4 w-4 mr-2" />
                  Add to Whitelist
                </DropdownMenuItem>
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
    <div className="w-full p-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Blocked Customers</h1>
          <p className="text-gray-600">Manage customer block status and whitelist</p>
        </div>
      </div>

      <div className="flex items-center py-4">
         <Input
          placeholder="Filter by email, name, or phone..."
          value={searchValue}
          onChange={(event) => {
            const value = event.target.value;
            handleSearchChange(value);
            // Also update table filter for immediate client-side feedback
            table.getColumn("email")?.setFilterValue(value);
          }}
          className="max-w-sm"
        />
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
              .map((column) => {
                return (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    className="capitalize"
                    checked={column.getIsVisible()}
                    onCheckedChange={(value) =>
                      column.toggleVisibility(!!value)
                    }
                  >
                    {column.id}
                  </DropdownMenuCheckboxItem>
                );
              })}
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

      {/* Custom Pagination Component */}
      <Pagination
        pagination={pagination}
        currentPage={currentPage}
        updateQuery={updateQuery}
      />
    </div>
  );
};

export default OrderLimiterComponent;