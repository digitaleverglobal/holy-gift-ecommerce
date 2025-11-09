"use client";

import { useState, useTransition, useEffect, Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Search,
  MoreHorizontal,
  Eye,
  Edit,
  Copy,
  Trash2,
  Download,
  ArrowUpDown,
  Package,
  Layers,
  Eye as EyeIcon,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hook/useDebounce";
import {
  Collection,
  CollectionPartialResponse,
  CollectionStatsResponse,
} from "../types/collection.types";
import CollectionSummary from "./CollectionSummary";
import CollectionSummarySkeleton from "./CollectionSummarySkeleton";
import Pagination from "@/components/Shared/Pagination";
import { collectionsApi } from "../lib/apis/collectionsApi";
import { ColumnDef } from "@tanstack/react-table";
import { DeleteCollectionConfirmDialog } from "./DeleteCollectionConfirmDialog";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";

export function CollectionsListPage({
  collectionsResponse,
  collectionStatsResponse,
}: {
  collectionsResponse: CollectionPartialResponse;
  collectionStatsResponse: Promise<CollectionStatsResponse>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const statusFilter = searchParams.get("status") || "all";
  const search = searchParams.get("search") || "";
  const sortBy = searchParams.get("sort") || "createdAt";
  const order = searchParams.get("order") || "desc";

  // Dialog states
  const [deleteCollection, setDeleteCollection] = useState<Collection | null>(
    null
  );
  const [searchInput, setSearchInput] = useState(search);
  const debouncedSearch = useDebounce(searchInput, 300);
  const [isPending, startTransition] = useTransition();

  const collections = collectionsResponse.collections;
  const pagination = collectionsResponse.pagination;

  // Local state for sorted collections (client-side sorting)
  const [sortedCollections, setSortedCollections] =
    useState<Collection[]>(collections);

  // Update sortedCollections when collections change (from server)
  useEffect(() => {
    setSortedCollections([...collections]);
  }, [collections]);

  // Helpers to update query params for non-sorting filters
  const updateQuery = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  useEffect(() => {
    if (debouncedSearch !== search) {
      updateQuery("search", debouncedSearch);
    }
  }, [debouncedSearch]);

  // Pagination
  const currentPage = Number(searchParams.get("page") || 1);

  const handleToggleStatus = async (collection: Collection) => {
    try {
      await collectionsApi.toggleStatus(collection._id.toString());
      toast.success(
        `Collection ${
          collection.status === "active" ? "deactivated" : "activated"
        } successfully`
      );
      startTransition(() => {
        router.refresh();
      });
    } catch (error) {
      toast.error("Failed to update collection status");
    }
  };

  const handleDeleteCollection = async (collectionId: string) => {
    try {
      await collectionsApi.delete(collectionId);
      toast.success("Collection deleted successfully");
      startTransition(() => {
        router.refresh();
      });
      setDeleteCollection(null);
    } catch (error) {
      toast.error("Failed to delete collection");
    }
  };

  const getStatusConfig = (
    status: string
  ): {
    label: string;
    variant: "default" | "outline" | "destructive" | "secondary";
    icon: React.ElementType;
  } => {
    switch (status) {
      case "active":
        return { label: "Active", variant: "default", icon: EyeIcon };
      case "inactive":
        return { label: "Inactive", variant: "outline", icon: Package };
      default:
        return { label: "Unknown", variant: "destructive", icon: ExternalLink };
    }
  };

  const columns: ColumnDef<Collection>[] = [
    {
      accessorKey: "title",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium"
        >
          Collection Details
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const collection = row.original;
        return (
          <div className="flex items-center gap-4">
            <div className="relative group">
              {collection.image ? (
                <img
                  src={collection.image}
                  alt={collection.title}
                  className="h-16 w-20 rounded-lg object-cover border-2 border-emerald-200 group-hover:border-emerald-400 transition-colors"
                />
              ) : (
                <div className="h-16 w-20 rounded-lg bg-emerald-50 flex items-center justify-center border-2 border-emerald-200">
                  <Layers className="h-6 w-6 text-emerald-400" />
                </div>
              )}
              <div className="absolute inset-0 bg-black/20 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-sm truncate">
                {collection.title}
              </p>
              <p className="text-xs text-muted-foreground truncate mb-1">
                {collection.translation}
              </p>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  Priority {collection.priority}
                </Badge>
                <div className="flex items-center gap-1">
                  <Package className="h-3 w-3 text-emerald-500" />
                  <span className="text-xs text-muted-foreground">
                    {/* {collection.items} items */}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const collection = row.original;
        const config = getStatusConfig(collection.status);
        const IconComponent = config.icon;

        return (
          <div className="flex items-center gap-2">
            <Badge variant={config.variant} className="text-xs capitalize">
              {config.label}
            </Badge>
          </div>
        );
      },
    },
    {
      accessorKey: "createdAt",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium"
        >
          Created
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const collection = row.original;
        return (
          <div className="text-sm">
            <p>
              {new Date(collection.created_at).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </p>
          </div>
        );
      },
      sortingFn: (rowA, rowB, columnId) => {
        const dateA = new Date(rowA.getValue(columnId)).getTime();
        const dateB = new Date(rowB.getValue(columnId)).getTime();
        return dateA - dateB;
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const collection = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.CAMPAIGN.MANAGE}
              >
                <DropdownMenuItem
                  onClick={() =>
                    router.push(
                      `/admin/promotion-management/collection/view/${collection._id}`
                    )
                  }
                >
                  <Eye className="mr-2 h-4 w-4" />
                  View Collection
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    router.push(
                      `/admin/promotion-management/collection/edit/${collection._id}`
                    )
                  }
                >
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Collection
                </DropdownMenuItem>
              </StrictUserPermissionsWrapper>

              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.CAMPAIGN.MANAGE}
              >
                <DropdownMenuItem
                  onClick={() => handleToggleStatus(collection)}
                >
                  {collection.status === "active" ? (
                    <>
                      <Package className="mr-2 h-4 w-4" />
                      Deactivate
                    </>
                  ) : (
                    <>
                      <EyeIcon className="mr-2 h-4 w-4" />
                      Activate
                    </>
                  )}
                </DropdownMenuItem>
              </StrictUserPermissionsWrapper>
              <DropdownMenuSeparator />

              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.CAMPAIGN.MANAGE}
              >
                <DropdownMenuItem
                  className="text-red-600"
                  onClick={() => setDeleteCollection(collection)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Collection
                </DropdownMenuItem>
              </StrictUserPermissionsWrapper>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header with Add Button */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold  ">Collection Management</h2>
          <p className="text-sm text-muted-foreground">
            Organize and curate product collections for better discovery
          </p>
        </div>
        <StrictUserPermissionsWrapper permission={PERMISSIONS.CAMPAIGN.MANAGE}>
          <Link href="/admin/promotion-management/collection/create-collection">
            <Button className="  transition-all duration-300">
              <Plus className="mr-2 h-4 w-4" />
              Create Collection
            </Button>
          </Link>
        </StrictUserPermissionsWrapper>
      </div>

      {/* Stats Cards */}
      <Suspense fallback={<CollectionSummarySkeleton />}>
        <CollectionSummary collectionStatsResponse={collectionStatsResponse} />
      </Suspense>

      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search collections..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="max-w-sm border-emerald-200 focus:border-emerald-400"
              />
            </div>
            <div className="flex gap-2">
              <Select
                value={statusFilter}
                onValueChange={(v) => updateQuery("status", v)}
              >
                <SelectTrigger className="w-[140px] border-emerald-200 focus:border-emerald-400">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable columns={columns} data={sortedCollections} />
          <Pagination
            pagination={pagination}
            currentPage={currentPage}
            updateQuery={updateQuery}
          />
        </CardContent>
      </Card>

      {/* Delete Dialog */}
      <DeleteCollectionConfirmDialog
        collection={deleteCollection}
        open={!!deleteCollection}
        onOpenChange={(open) => !open && setDeleteCollection(null)}
        onConfirm={() =>
          deleteCollection &&
          handleDeleteCollection(deleteCollection._id.toString())
        }
      />
    </div>
  );
}
