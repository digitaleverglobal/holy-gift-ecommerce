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
  Copy,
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
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";
import { getFullUrl } from "@/lib/uploadToCloud";

export function CampaignsListPage({
  campaignsResponse,
  campaignStatsResponse,
}: {
  campaignsResponse: CampaignPartialResponse;
  campaignStatsResponse: Promise<CampaignStatsResponse>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const statusFilter = searchParams?.get("status") || "all";
  const search = searchParams?.get("search") || "";
  const sortBy = searchParams?.get("sort") || "created_at";
  const order = searchParams?.get("order") || "desc";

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
    const params = new URLSearchParams(searchParams?.toString() || "");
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
  const currentPage = Number(searchParams?.get("page") || 1);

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

  const handleCopySlug = async (campaign: Campaign) => {
    const slug = (campaign as any).slug;
    if (slug) {
      try {
        await navigator.clipboard.writeText(
          `${
            process.env.NEXT_PUBLIC_BASE_URL || window.location.origin
          }/campaign/${slug}`
        );
        toast.success("Campaign URL copied to clipboard!");
      } catch (err) {
        toast.error("Failed to copy URL");
      }
    } else {
      toast.error("Campaign slug not found");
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
      accessorKey: "titles",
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

        // Get the primary cover content
        const primaryImage =
          campaign.cover_content_type === "images" &&
          campaign.cover_images &&
          campaign.cover_images.length > 0
            ? campaign.cover_images[0]
            : null;

        // Calculate total content count
        const totalCoverContent =
          campaign.cover_content_type === "images"
            ? campaign.cover_images?.length || 0
            : campaign.cover_youtube_urls?.length || 0;

        const totalGalleryContent =
          (campaign.gallery_sections?.reduce(
            (acc, section) => acc + section.images.length,
            0
          ) || 0) + (campaign.gallery_images?.length || 0);

        const totalImages = totalCoverContent + totalGalleryContent;

        // Get the first title or fallback
        const primaryTitle =
          campaign.titles && campaign.titles.length > 0
            ? campaign.titles[0]
            : "Untitled Campaign";

        return (
          <div className="flex items-center gap-4">
            <div className="relative group">
              {primaryImage ? (
                <div className="relative">
                  <Image
                    src={getFullUrl(primaryImage)}
                    alt={primaryTitle}
                    width={80}
                    height={64}
                    className="h-16 w-20 rounded-lg object-cover border-2 border-border group-hover:border-primary transition-colors"
                  />
                  {totalImages > 1 && (
                    <div className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center font-semibold">
                      {totalImages}
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-16 w-20 rounded-lg bg-muted flex items-center justify-center border-2 border-border">
                  <Megaphone className="h-6 w-6 text-muted-foreground" />
                </div>
              )}
              <div className="absolute inset-0 bg-black/20 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="min-w-0 flex-1">
              <p
                className="font-medium text-sm text-wrap max-w-[500px]"
                title={primaryTitle}
                dangerouslySetInnerHTML={{ __html: primaryTitle }}
              />
              {/* {primaryTitle}
              </p> */}
              {campaign.titles && campaign.titles.length > 1 && (
                <p className="text-xs text-muted-foreground mb-1">
                  +{campaign.titles.length - 1} more title
                  {campaign.titles.length > 2 ? "s" : ""}
                </p>
              )}
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {totalCoverContent > 0 && (
                  <span>
                    Cover {campaign.cover_content_type}: {totalCoverContent}
                  </span>
                )}
                {totalGalleryContent > 0 && (
                  <span>Gallery: {totalGalleryContent}</span>
                )}
                {campaign.regular_price && (
                  <div className="text-xs text-gray-600">
                    <span className="font-medium">
                      ৳{campaign.regular_price}
                    </span>
                    {campaign.offer_price && (
                      <span className="ml-1 text-green-600">
                        (৳{campaign.offer_price})
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      },
      sortingFn: (rowA, rowB, columnId) => {
        const titleA =
          rowA.original.titles && rowA.original.titles.length > 0
            ? rowA.original.titles[0].toLowerCase()
            : "";
        const titleB =
          rowB.original.titles && rowB.original.titles.length > 0
            ? rowB.original.titles[0].toLowerCase()
            : "";
        return titleA.localeCompare(titleB);
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const campaign = row.original;
        const isExpired =
          campaign.ending_date && new Date(campaign.ending_date) < new Date();

        return (
          <div className="flex flex-col gap-1">
            <Badge
              variant={campaign.status === "active" ? "default" : "secondary"}
              className="text-xs capitalize"
            >
              {campaign.status}
            </Badge>
            {isExpired && (
              <Badge variant="destructive" className="text-xs">
                Expired
              </Badge>
            )}
            {campaign.is_show_home_page && (
              <Badge variant="outline" className="text-xs">
                Home Page
              </Badge>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "product_variants",
      header: "Products",
      cell: ({ row }) => {
        const campaign = row.original;
        const productCount = campaign.product_variants?.length || 0;

        return (
          <div className="text-sm text-center">
            <span className="font-medium">{productCount}</span>
            <p className="text-xs text-muted-foreground">products</p>
          </div>
        );
      },
    },
    {
      accessorKey: "ending_date",
      header: "End Date",
      cell: ({ row }) => {
        const campaign = row.original;

        if (!campaign.ending_date) {
          return (
            <span className="text-sm text-muted-foreground">No end date</span>
          );
        }

        const endDate = new Date(campaign.ending_date);
        const isExpired = endDate < new Date();

        return (
          <div className={`text-sm ${isExpired ? "text-red-600" : ""}`}>
            <p>
              {endDate.toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </p>
            <p className="text-xs text-muted-foreground">
              {endDate.toLocaleDateString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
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

              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.CAMPAIGN.MANAGE}
              >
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
              </StrictUserPermissionsWrapper>

              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.CAMPAIGN.MANAGE}
              >
                <DropdownMenuItem onClick={() => handleCopySlug(campaign)}>
                  <Copy className="mr-2 h-4 w-4" />
                  Copy Campaign URL
                </DropdownMenuItem>
              </StrictUserPermissionsWrapper>

              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.CAMPAIGN.MANAGE}
              >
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
              </StrictUserPermissionsWrapper>

              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.CAMPAIGN.MANAGE}
              >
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
              </StrictUserPermissionsWrapper>
              <DropdownMenuSeparator />

              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.CAMPAIGN.MANAGE}
              >
                <DropdownMenuItem
                  className="text-red-600"
                  onClick={() => setDeleteCampaign(campaign)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Campaign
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
          <h2 className="text-2xl font-semibold ">Campaign Management</h2>
          <p className="text-sm text-muted-foreground">
            Create and manage marketing campaigns to boost your sales
          </p>
        </div>
        <StrictUserPermissionsWrapper permission={PERMISSIONS.CAMPAIGN.MANAGE}>
          <Link href="/admin/promotion-management/campaign/create-campaign">
            <Button className=" transition-all duration-300">
              <Plus className=" h-4 w-4" />
              Create Campaign
            </Button>
          </Link>
        </StrictUserPermissionsWrapper>
      </div>

      {/* Stats Cards */}
      <Suspense fallback={<CampaignSummarySkeleton />}>
        <CampaignSummary campaignStatsResponse={campaignStatsResponse} />
      </Suspense>

      {/* Search and Filter */}
      <Card className="gap-0">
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
