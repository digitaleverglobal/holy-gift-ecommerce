"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ChevronDown,
  Edit,
  Eye,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

import { getFullUrl } from "@/lib/uploadToCloud";
import { Badge } from "@/components/ui/badge";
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

import { HeroSection } from "../types/hero-section.types";
import {
  getHeroSections,
  deleteHeroSection,
} from "../lib/api/heroSectionService";
import { HeroSectionSkeleton } from "./HeroSectionSkeleton";
import { AddHeroSectionDialog } from "./AddHeroSectionDialog";
import { EditHeroSectionDialog } from "./EditHeroSectionDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";

export function HeroSectionPage() {
  const [data, setData] = useState<HeroSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState({});
  const [globalFilter, setGlobalFilter] = useState("");
  const [productsMap, setProductsMap] = useState<
    Record<string, { title: string; images: string[] }>
  >({});

  // Dialog states
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedHeroSectionId, setSelectedHeroSectionId] = useState<
    string | null
  >(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Pagination
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10,
  });

  const columns: ColumnDef<HeroSection>[] = [
    {
      accessorKey: "banner_image",
      header: "Banner Image",
      cell: ({ row }) => {
        const imageUrl = row.getValue("banner_image") as string;
        return (
          <div className="w-16 h-16">
            <img
              src={getFullUrl(imageUrl) || "/placeholder.svg"}
              alt="Banner"
              className="w-full h-full object-cover rounded"
            />
          </div>
        );
      },
    },
    {
      accessorKey: "feature_product_1",
      header: "Featured Product 1",
      cell: ({ row }) => {
        const productId = row.getValue("feature_product_1") as string;
        if (!productId) {
          return <span className="text-gray-500 italic">-</span>;
        }

        const product = productsMap[productId];
        if (!product) {
          return <span className="text-sm text-muted-foreground">-</span>;
        }

        return (
          <div className="flex items-center gap-2">
            <img
              src={getFullUrl(product.images[0]) || "/placeholder.jpg"}
              alt={product.title}
              className="w-8 h-8 object-cover rounded"
            />
            <span className="text-sm font-medium text-wrap">
              {product.title}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "feature_product_2",
      header: "Featured Product 2",
      cell: ({ row }) => {
        const productId = row.getValue("feature_product_2") as string;
        if (!productId) {
          return <span className="text-gray-500 italic">-</span>;
        }

        const product = productsMap[productId];
        if (!product) {
          return (
            <span className="text-sm text-muted-foreground">Loading...</span>
          );
        }

        return (
          <div className="flex items-center gap-2">
            <img
              src={getFullUrl(product.images[0]) || "/placeholder.jpg"}
              alt={product.title}
              className="w-8 h-8 object-cover rounded"
            />
            <span className="text-sm font-medium text-wrap">
              {product.title}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "feature_product_3",
      header: "Featured Product 3",
      cell: ({ row }) => {
        const productId = row.getValue("feature_product_3") as string;
        if (!productId) {
          return <span className="text-gray-500 italic">-</span>;
        }

        const product = productsMap[productId];
        if (!product) {
          return <span className="text-sm text-muted-foreground">-</span>;
        }

        return (
          <div className="flex items-center gap-2">
            <img
              src={getFullUrl(product.images[0]) || "/placeholder.jpg"}
              alt={product.title}
              className="w-8 h-8 object-cover rounded"
            />
            <span className="text-sm font-medium text-wrap">
              {product.title}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as string;
        return (
          <Badge variant={status === "active" ? "default" : "secondary"}>
            {status}
          </Badge>
        );
      },
    },
    {
      accessorKey: "created_at",
      header: "Created At",
      cell: ({ row }) => {
        const date = new Date(row.getValue("created_at"));
        return <span className="text-sm">{date.toLocaleDateString()}</span>;
      },
    },
    {
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const heroSection = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  setSelectedHeroSectionId(heroSection._id);
                  setEditDialogOpen(true);
                }}
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setSelectedHeroSectionId(heroSection._id);
                  setDeleteDialogOpen(true);
                }}
                className="text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onPaginationChange: setPagination,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
      pagination,
      globalFilter,
    },
  });

  const fetchProductDetails = async (productIds: string[]) => {
    try {
      const uniqueIds = [...new Set(productIds.filter(Boolean))];
      if (uniqueIds.length === 0) return {};

      const response = await fetch(
        "/api/admin/products?limit=100&status=active"
      );
      const result = await response.json();

      if (result.success) {
        const products = result.data?.products || [];
        const productMap: Record<string, { title: string; images: string[] }> =
          {};

        products.forEach((product: any) => {
          if (uniqueIds.includes(product._id)) {
            productMap[product._id] = {
              title: product.title || "Unknown Product",
              images: product.images || [],
            };
          }
        });

        return productMap;
      }
    } catch (error) {
      console.error("Error fetching product details:", error);
    }
    return {};
  };

  const fetchHeroSections = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getHeroSections({
        page: pagination.pageIndex + 1,
        limit: pagination.pageSize,
        search: globalFilter,
      });

      if (response.success) {
        const heroSections = response.data.hero_sections;
        setData(heroSections);

        // Extract all product IDs from hero sections
        const productIds: string[] = [];
        heroSections.forEach((section) => {
          if (section.feature_product_1)
            productIds.push(section.feature_product_1);
          if (section.feature_product_2)
            productIds.push(section.feature_product_2);
          if (section.feature_product_3)
            productIds.push(section.feature_product_3);
        });

        // Fetch product details
        const productMap = await fetchProductDetails(productIds);
        setProductsMap(productMap);
      }
    } catch (error: any) {
      console.error("Error fetching hero sections:", error);
      toast.error("Failed to fetch hero sections");
    } finally {
      setLoading(false);
    }
  }, [pagination.pageIndex, pagination.pageSize, globalFilter]);

  useEffect(() => {
    fetchHeroSections();
  }, [fetchHeroSections]);

  const handleDelete = async () => {
    if (!selectedHeroSectionId) return;

    setDeleteLoading(true);
    try {
      const response = await deleteHeroSection(selectedHeroSectionId);

      if (response.success) {
        toast.success("Hero section deleted successfully");
        fetchHeroSections();
        setDeleteDialogOpen(false);
        setSelectedHeroSectionId(null);
      }
    } catch (error: any) {
      console.error("Error deleting hero section:", error);
      toast.error(
        error.response?.data?.message || "Failed to delete hero section"
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleDialogSubmit = () => {
    fetchHeroSections();
  };

  return (
    <div className="w-full space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Hero Sections
          </h1>
          <p className="text-muted-foreground">
            Manage your website hero sections and featured products.
          </p>
        </div>
        <Button onClick={() => setAddDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Hero Section
        </Button>
      </div>

      <div className="flex items-center py-4">
        <div className="flex items-center space-x-2">
          <Input
            placeholder="Search hero sections..."
            value={globalFilter}
            onChange={(event) => setGlobalFilter(event.target.value)}
            className="max-w-sm"
          />
        </div>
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

      <div className="rounded-md border bg-white/85">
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
            {loading ? (
              <HeroSectionSkeleton />
            ) : table.getRowModel().rows?.length ? (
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
                  No hero sections found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-end space-x-2 py-4">
        <div className="flex-1 text-sm text-muted-foreground">
          {table.getFilteredSelectedRowModel().rows.length} of{" "}
          {table.getFilteredRowModel().rows.length} row(s) selected.
        </div>
        <div className="space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </Button>
        </div>
      </div>

      {/* Dialogs */}
      <AddHeroSectionDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        onSubmit={handleDialogSubmit}
      />

      <EditHeroSectionDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onSubmit={handleDialogSubmit}
        heroSectionId={selectedHeroSectionId}
      />

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete Hero Section"
        description="Are you sure you want to delete this hero section? This action cannot be undone."
      />
    </div>
  );
}
