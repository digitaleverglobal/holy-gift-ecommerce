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
import { ChevronDown, MoreHorizontal, Shield, ShieldOff, UserCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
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

interface WhiteListedComponentsProps {
  whitelistedCustomers: ICustomerDoc[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  currentPage: number;
}

// Action types for better type safety
type BlockStatusAction = 'none' | 'auto_blocked' | 'permanent';

interface ActionConfig {
  status: BlockStatusAction;
  reason: string;
  successMessage: string;
  errorMessage: string;
}

const WhiteListedComponents = ({ 
  whitelistedCustomers, 
  pagination, 
  currentPage, 
}: WhiteListedComponentsProps) => {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchValue, setSearchValue] = useState("");
  const timeoutRef = useRef<NodeJS.Timeout>(null);

  // Table state
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState({});

  // URL query management
  const updateQuery = useCallback((key: string, value: string | null | undefined) => {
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
    
    startTransition(() => {
      router.push(newUrl, { scroll: false });
    });
  }, [searchParams, router]);

  const handleSearchChange = useCallback((value: string) => {
    setSearchValue(value);
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    timeoutRef.current = setTimeout(() => {
      updateQuery("searchTerm", value || null);
    }, 500);
  }, [updateQuery]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Generic block status update handler
  const updateBlockStatus = async (customer: ICustomerDoc, config: ActionConfig) => {
    try {
      const response = await fetch(`/api/admin/block-status/${customer._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: config.status,
          reason: config.reason
        }),
      });

      if (response.ok) {
        toast.success(config.successMessage, {
          description: `${customer.name} - ${config.successMessage.split(' ').slice(1).join(' ')}`,
        });
        router.refresh();
      } else {
        throw new Error(config.errorMessage);
      }
    } catch (error) {
      toast.error(config.errorMessage, {
        description: "Please try again.",
      });
    }
  };

  // Specific action handlers
  const handleRemoveFromWhitelist = (customer: ICustomerDoc) => 
    updateBlockStatus(customer, {
      status: 'none',
      reason: 'Removed from whitelist by admin',
      successMessage: "Customer Removed from Whitelist",
      errorMessage: 'Failed to remove customer from whitelist'
    });

  const handleBlockPermanently = (customer: ICustomerDoc) => 
    updateBlockStatus(customer, {
      status: 'permanent',
      reason: 'Permanently blocked by admin',
      successMessage: "Customer Blocked Permanently",
      errorMessage: 'Failed to block customer permanently'
    });

  const handleAutoBlock = (customer: ICustomerDoc) => 
    updateBlockStatus(customer, {
      status: 'auto_blocked',
      reason: 'Added to auto-block by admin',
      successMessage: "Customer Auto-Blocked",
      errorMessage: 'Failed to auto-block customer'
    });

  // Table column definitions
  const columns: ColumnDef<ICustomerDoc>[] = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => <div className="font-medium">{row.getValue("name")}</div>,
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => <div className="font-medium">{row.getValue("email") || "N/A"}</div>,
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
      cell: ({ row }) => <div className="font-mono">{row.getValue("phone")}</div>,
    },
    {
      accessorKey: "total_order",
      header: "Total Orders",
      cell: ({ row }) => (
        <div className="text-center font-medium">
          {row.getValue("total_order") || 0}
        </div>
      ),
    },
    {
      accessorKey: "block_info.status",
      header: "Status",
      cell: () => (
        <span className="px-2 py-1 rounded-full text-xs font-medium border bg-green-100 text-green-800 border-green-200">
          <UserCheck className="w-3 h-3 inline mr-1" />
          Whitelisted
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      enableHiding: false,
      cell: ({ row }) => {
        const customer = row.original;
        const actionItems = [
          {
            label: "Remove from Whitelist",
            onClick: () => handleRemoveFromWhitelist(customer),
            className: "text-orange-600 focus:text-orange-600",
            icon: ShieldOff,
          },
          {
            label: "Move to Auto-Block",
            onClick: () => handleAutoBlock(customer),
            className: "text-red-600 focus:text-red-600",
            icon: Shield,
          },
          {
            label: "Block Permanently",
            onClick: () => handleBlockPermanently(customer),
            className: "text-red-600 focus:text-red-600",
            icon: Shield,
          },
        ];

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Whitelist Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {actionItems.map((item, index) => (
                <DropdownMenuItem 
                  key={index}
                  onClick={item.onClick}
                  className={item.className}
                >
                  <item.icon className="h-4 w-4 mr-2" />
                  {item.label}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  // React Table instance
  const table = useReactTable({
    data: whitelistedCustomers,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: { sorting, columnFilters, columnVisibility, rowSelection },
  });

  return (
    <div className="w-full p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Whitelisted Customers</h1>
          <p className="text-gray-600">Manage customers who are exempt from order limits</p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center py-4">
        <Input
          placeholder="Filter by name, email, or phone..."
          value={searchValue}
          onChange={(event) => {
            const value = event.target.value;
            handleSearchChange(value);
            table.getColumn("name")?.setFilterValue(value);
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
      
      {/* Table */}
      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  No whitelisted customers found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <Pagination
        pagination={pagination}
        currentPage={currentPage}
        updateQuery={updateQuery}
      />
    </div>
  );
};

export default WhiteListedComponents;