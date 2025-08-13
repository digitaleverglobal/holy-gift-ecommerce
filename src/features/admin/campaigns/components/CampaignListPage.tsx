"use client";

import { useState, useEffect } from "react";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Input } from "@/components/ui/input";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Eye,
  Copy,
  Download,
  ArrowUpDown,
  Megaphone,
  TrendingUp,
  Calendar,
  Search,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Campaign, campaignsApi } from "../lib/api/campaign";

export default function CampaignsListPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("created_at");
  const [stats, setStats] = useState({
    total_campaigns: 0,
    active_campaigns: 0,
    inactive_campaigns: 0,
    recent_campaigns: 0,
  });

  // Fetch campaigns and stats
  const fetchCampaigns = async () => {
    try {
      setLoading(true);
      const [campaignsResponse, statsResponse] = await Promise.all([
        campaignsApi.getAll({
          search: searchTerm || undefined,
          status:
            statusFilter !== "all"
              ? (statusFilter as "active" | "inactive")
              : undefined,
          sort: sortBy,
          order: "desc",
        }),
        campaignsApi.getStats(),
      ]);
      setCampaigns(campaignsResponse.data.campaigns);
      setStats(statsResponse.data);
    } catch (error) {
      toast.error("Failed to fetch campaigns");
      console.error("Error fetching campaigns:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, [searchTerm, statusFilter, sortBy]);

  const handleToggleStatus = async (campaign: Campaign) => {
    try {
      await campaignsApi.toggleStatus(campaign._id);
      toast.success(
        `Campaign ${
          campaign.status === "active" ? "deactivated" : "activated"
        } successfully`
      );
      fetchCampaigns();
    } catch (error) {
      toast.error("Failed to update campaign status");
    }
  };

  const handleDeleteCampaign = async (campaign: Campaign) => {
    if (!confirm(`Are you sure you want to delete "${campaign.title}"?`))
      return;

    try {
      await campaignsApi.delete(campaign._id);
      toast.success("Campaign deleted successfully");
      fetchCampaigns();
    } catch (error) {
      toast.error("Failed to delete campaign");
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Define columns for DataTable
  const columns: ColumnDef<Campaign>[] = [
    {
      accessorKey: "title",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium"
          >
            Campaign Details
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const campaign = row.original;
        return (
          <div className="flex items-center gap-4">
            <div className="relative group">
              {campaign.photo ? (
                <img
                  src={campaign.photo || "/placeholder.svg"}
                  alt={campaign.title}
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
              <p className="text-xs text-muted-foreground truncate mb-1">
                {campaign.description || "No description"}
              </p>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  ID: {campaign._id.slice(-6)}
                </Badge>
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
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium"
          >
            Created
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const campaign = row.original;
        return (
          <div className="text-sm">
            <p>{formatDate(campaign.created_at)}</p>
            <p className="text-xs text-muted-foreground">
              Updated: {formatDate(campaign.updated_at)}
            </p>
          </div>
        );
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
              <DropdownMenuItem>
                <Eye className="mr-2 h-4 w-4" />
                View Campaign
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Edit className="mr-2 h-4 w-4" />
                Edit Campaign
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Copy className="mr-2 h-4 w-4" />
                Duplicate Campaign
              </DropdownMenuItem>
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
                onClick={() => handleDeleteCampaign(campaign)}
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

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
        <div className="h-96 bg-muted animate-pulse rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            Campaign Management
          </h1>
          <p className="text-muted-foreground">
            Create and manage marketing campaigns to boost your sales
          </p>
        </div>
        <Link href="/admin/promotion-management/campaign/create-campaign">
          <Button className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 shadow-lg hover:shadow-xl transition-all duration-300">
            <Plus className="w-4 h-4 mr-2" />
            Create Campaign
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-purple-500 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Campaigns
            </CardTitle>
            <Megaphone className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-700 dark:text-purple-300">
              {stats.total_campaigns}
            </div>
            <p className="text-xs text-purple-600 dark:text-purple-400">
              {stats.active_campaigns} active
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-green-500 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Campaigns
            </CardTitle>
            <ToggleRight className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-700 dark:text-green-300">
              {stats.active_campaigns}
            </div>
            <p className="text-xs text-green-600 dark:text-green-400">
              Currently running
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-gray-500 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Inactive Campaigns
            </CardTitle>
            <ToggleLeft className="h-4 w-4 text-gray-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-700 dark:text-gray-300">
              {stats.inactive_campaigns}
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Paused or ended
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-blue-500 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recent</CardTitle>
            <Calendar className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
              {stats.recent_campaigns}
            </div>
            <p className="text-xs text-blue-600 dark:text-blue-400">
              This month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters Section */}
      <Card className="border-2 border-dashed border-purple-200 dark:border-purple-800 bg-gradient-to-r from-purple-50/50 to-pink-50/50 dark:from-purple-950/50 dark:to-pink-950/50">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-purple-600" />
            Filters & Search
          </CardTitle>
          <CardDescription>
            Filter campaigns and search by title or description
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search campaigns..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-purple-200 focus:border-purple-400"
              />
            </div>
            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px] border-purple-200 focus:border-purple-400">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
            {/* Sort By */}
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full sm:w-[180px] border-purple-200 focus:border-purple-400">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="created_at">Created Date</SelectItem>
                <SelectItem value="updated_at">Updated Date</SelectItem>
                <SelectItem value="title">Title</SelectItem>
                <SelectItem value="status">Status</SelectItem>
              </SelectContent>
            </Select>
            {/* Export Button */}
            <Button
              variant="outline"
              className="w-full sm:w-auto ml-auto border-purple-200 hover:bg-purple-50 dark:hover:bg-purple-950 bg-transparent"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Data
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* DataTable */}
      <Card className="shadow-xl border-0 bg-gradient-to-br from-white to-purple-50/30 dark:from-gray-900 dark:to-purple-950/30">
        <CardHeader className="bg-gradient-to-r from-purple-600/10 to-pink-600/10 rounded-t-lg">
          <CardTitle className="flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-purple-600" />
            Campaign Management
          </CardTitle>
          <CardDescription>{campaigns.length} campaigns found</CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <DataTable columns={columns} data={campaigns} />
        </CardContent>
      </Card>
    </div>
  );
}
