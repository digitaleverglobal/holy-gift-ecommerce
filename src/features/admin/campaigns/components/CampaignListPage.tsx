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
  Trash2,
  ToggleLeft,
  ToggleRight,
  Megaphone,
  ArrowUpDown,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hook/useDebounce";
import { campaignsApi } from "../lib/api/campaign";
import Pagination from "@/components/Shared/Pagination";
import {
  Campaign,
  CampaignPartialResponse,
  CampaignStatsResponse,
} from "../types/campaign.types";
import { ColumnDef } from "@tanstack/react-table";
import CampaignSummary from "./CampaignSummary";
import CampaignSummarySkeleton from "./CampaignSummarySkeleton";
import { DeleteCampaignConfirmDialog } from "./DeleteCampaignConfirmDialog";
import Image from "next/image";

export function CampaignsListPage({
  campaignsResponse,
  campaignStatsResponse,
}: {
  campaignsResponse: CampaignPartialResponse;
  campaignStatsResponse: Promise<CampaignStatsResponse>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const statusFilter = searchParams.get("status") || "all";
  const search = searchParams.get("search") || "";
  const sortBy = searchParams.get("sort") || "created_at";
  const order = searchParams.get("order") || "desc";

  // Dialog states
  const [deleteCampaign, setDeleteCampaign] = useState<Campaign | null>(null);
  const [searchInput, setSearchInput] = useState(search);
  const debouncedSearch = useDebounce(searchInput, 300);
  const [isPending, startTransition] = useTransition();

  const campaigns = campaignsResponse.campaigns;
  const pagination = campaignsResponse.pagination;

  // Local state for sorted campaigns (client-side sorting)
  const [sortedCampaigns, setSortedCampaigns] = useState<Campaign[]>(campaigns);

  // Update sortedCampaigns when campaigns change (from server)
  useEffect(() => {
    setSortedCampaigns([...campaigns]);
  }, [campaigns]);

  // Helpers to update query params (for non-sorting filters)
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

  const handleToggleStatus = async (campaign: Campaign) => {
    try {
      await campaignsApi.toggleStatus(campaign._id);
      toast.success(
        `Campaign ${
          campaign.status === "active" ? "deactivated" : "activated"
        } successfully`
      );
      startTransition(() => {
        router.refresh();
      });
    } catch (error) {
      toast.error("Failed to update campaign status");
    }
  };

  const handleDeleteCampaign = async (campaignId: string) => {
    try {
      await campaignsApi.delete(campaignId);
      startTransition(() => {
        router.refresh();
      });
      toast.success("Campaign deleted successfully");
      setDeleteCampaign(null);
    } catch (error) {
      toast.error("Failed to delete campaign");
    }
  };

  const columns: ColumnDef<Campaign>[] = [
    {
      accessorKey: "title",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium"
        >
          Campaign Details
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const campaign = row.original;
        return (
          <div className="flex items-center gap-4">
            <div className="relative group">
              {campaign.photo ? (
                <Image
                  src={campaign.photo || "/placeholder.svg"}
                  alt={campaign.title}
                  width={80}
                  height={64}
                  className="h-16 w-20 rounded-lg object-cover border-2 border-border group-hover:border-primary transition-colors"
                />
              ) : (
                <div className="h-16 w-20 rounded-lg bg-muted flex items-center justify-center border-2 border-border">
                  <Megaphone className="h-6 w-6 text-muted-foreground" />
                </div>
              )}
              <div className="absolute inset-0 bg-black/20 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-sm truncate">{campaign.title}</p>
              <p className="text-xs text-muted-foreground mb-1">
                {(() => {
                  // Remove HTML tags to get plain text
                  const text = campaign.description
                    ? campaign.description.replace(/<[^>]+>/g, "")
                    : "No description";

                  // Limit to 50 chars
                  const truncated =
                    text.length > 50 ? text.slice(0, 50).trim() + "..." : text;

                  return truncated;
                })()}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const campaign = row.original;
        return (
          <Badge
            variant={campaign.status === "active" ? "default" : "secondary"}
            className="text-xs capitalize"
          >
            {campaign.status}
          </Badge>
        );
      },
    },
    {
      accessorKey: "created_at",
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
        const campaign = row.original;
        return (
          <div className="text-sm">
            <p>
              {new Date(campaign.created_at).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </p>
            <p className="text-xs text-muted-foreground">
              Updated:{" "}
              {new Date(campaign.updated_at).toLocaleDateString("en-US", {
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
        const campaign = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() =>
                  router.push(
                    `/admin/promotion-management/campaign/view/${campaign._id}`
                  )
                }
              >
                <Eye className="mr-2 h-4 w-4" />
                View Campaign
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  router.push(
                    `/admin/promotion-management/campaign/edit/${campaign._id}`
                  )
                }
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit Campaign
              </DropdownMenuItem>
              {/* <DropdownMenuItem>
                <Copy className="mr-2 h-4 w-4" />
                Duplicate Campaign
              </DropdownMenuItem> */}
              <DropdownMenuItem onClick={() => handleToggleStatus(campaign)}>
                {campaign.status === "active" ? (
                  <>
                    <ToggleLeft className="mr-2 h-4 w-4" />
                    Deactivate
                  </>
                ) : (
                  <>
                    <ToggleRight className="mr-2 h-4 w-4" />
                    Activate
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-red-600"
                onClick={() => setDeleteCampaign(campaign)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Campaign
              </DropdownMenuItem>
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
          <h2 className="text-3xl font-semibold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            Campaign Management
          </h2>
          <p className="text-sm text-muted-foreground">
            Create and manage marketing campaigns to boost your sales
          </p>
        </div>
        <Link href="/admin/promotion-management/campaign/create-campaign">
          <Button className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 shadow-lg hover:shadow-xl transition-all duration-300">
            <Plus className="mr-2 h-4 w-4" />
            Create Campaign
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <Suspense fallback={<CampaignSummarySkeleton />}>
        <CampaignSummary campaignStatsResponse={campaignStatsResponse} />
      </Suspense>

      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search campaigns..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="max-w-sm border-purple-200 focus:border-purple-400"
              />
            </div>
            <div className="flex gap-2">
              <Select
                value={statusFilter}
                onValueChange={(v) => updateQuery("status", v)}
              >
                <SelectTrigger className="w-[140px] border-purple-200 focus:border-purple-400">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>

              {/* <Button
                variant="outline"
                className="border-purple-200 hover:bg-purple-50 dark:hover:bg-purple-950 bg-transparent"
              >
                <Download className="w-4 h-4 mr-2" />
                Export Data
              </Button> */}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable columns={columns} data={sortedCampaigns} />
          <Pagination
            pagination={pagination}
            currentPage={currentPage}
            updateQuery={updateQuery}
          />
        </CardContent>
      </Card>

      <DeleteCampaignConfirmDialog
        campaign={deleteCampaign}
        open={!!deleteCampaign}
        onOpenChange={(open) => !open && setDeleteCampaign(null)}
        onConfirm={() =>
          deleteCampaign && handleDeleteCampaign(deleteCampaign._id)
        }
      />
    </div>
  );
}
