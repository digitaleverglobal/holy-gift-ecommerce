"use client";

import React, { useState, useMemo } from "react";
import { menuData } from "@/data/menuData";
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
import { ColumnDef } from "@tanstack/react-table";
import {
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Eye,
  Copy,
  Download,
  ArrowUpDown,
  Package,
  TrendingUp,
  Users,
  Heart,
  Layers,
  Calendar,
  Star,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { collectionsData } from "../data/collectionData";
import { Collection } from "../types/collection";

export default function CollectionsPage() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("priority");

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("en-US").format(num);
  };

  // Filter collections based on criteria
  const filteredCollections = useMemo(() => {
    let filtered = collectionsData.filter((collection) => {
      const matchesStatus =
        statusFilter === "all" || collection.status === statusFilter;
      const matchesPriority =
        priorityFilter === "all" ||
        collection.priority.toString() === priorityFilter;
      return matchesStatus && matchesPriority;
    });

    // Sort collections
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "title":
          return a.title.localeCompare(b.title);
        case "priority":
          return a.priority - b.priority;
        case "items":
          return b.items - a.items;
        case "engagement":
          return b.engagement - a.engagement;
        case "created":
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        default:
          return 0;
      }
    });

    return filtered;
  }, [statusFilter, priorityFilter, sortBy]);

  const getStatusConfig = (status: string) => {
    const configs = {
      active: { label: "Active", variant: "default" as const, icon: Eye },
      private: {
        label: "Private",
        variant: "secondary" as const,
        icon: Package,
      },
      external: {
        label: "External",
        variant: "outline" as const,
        icon: ExternalLink,
      },
    };
    return configs[status as keyof typeof configs] || configs.active;
  };

  // Define columns for DataTable
  const columns: ColumnDef<Collection>[] = [
    {
      accessorKey: "title",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium"
          >
            Collection Details
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const collection = row.original;
        return (
          <div className="flex items-center gap-4">
            <div className="relative group">
              <img
                src={collection.campaignImage}
                alt={collection.title}
                className="h-16 w-20 rounded-lg object-cover border-2 border-border group-hover:border-primary transition-colors"
              />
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
                  <Package className="h-3 w-3 text-blue-500" />
                  <span className="text-xs text-muted-foreground">
                    {collection.items} items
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
            <IconComponent className="h-4 w-4" />
            <Badge variant={config.variant} className="text-xs capitalize">
              {config.label}
            </Badge>
          </div>
        );
      },
    },
    {
      accessorKey: "performance",
      header: "Performance",
      cell: ({ row }) => {
        const collection = row.original;
        return (
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <Eye className="h-3 w-3 text-blue-500" />
              <span>{formatNumber(collection.views)} views</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <Heart className="h-3 w-3 text-red-500" />
              <span>{collection.engagement}% engagement</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <Layers className="h-3 w-3 text-green-500" />
              <span>{collection.items} items</span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "createdAt",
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
        const collection = row.original;
        return (
          <div className="text-sm">
            <p>{formatDate(collection.createdAt)}</p>
            <p className="text-xs text-muted-foreground">
              by {collection.createdBy}
            </p>
          </div>
        );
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
              <DropdownMenuItem>
                <Eye className="mr-2 h-4 w-4" />
                View Collection
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Edit className="mr-2 h-4 w-4" />
                Edit Collection
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Copy className="mr-2 h-4 w-4" />
                Duplicate Collection
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-red-600">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Collection
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
            Collection Management
          </h1>
          <p className="text-muted-foreground">
            Organize and curate product collections for better discovery
          </p>
        </div>
        <Link href="/admin/promotion-management/collection/create-collection">
          <Button className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-lg hover:shadow-xl transition-all duration-300">
            <Plus className="w-4 h-4 mr-2" />
            Create Collection
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-emerald-500 bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-950 dark:to-emerald-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Collections
            </CardTitle>
            <Layers className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
              {collectionsData.length}
            </div>
            <p className="text-xs text-emerald-600 dark:text-emerald-400">
              {collectionsData.filter((c) => c.status === "active").length}{" "}
              active
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-blue-500 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
            <Package className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
              {formatNumber(
                collectionsData.reduce((sum, c) => sum + c.items, 0)
              )}
            </div>
            <p className="text-xs text-blue-600 dark:text-blue-400">
              Across all collections
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Views</CardTitle>
            <Eye className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-700 dark:text-purple-300">
              {formatNumber(
                collectionsData.reduce((sum, c) => sum + c.views, 0)
              )}
            </div>
            <p className="text-xs text-purple-600 dark:text-purple-400">
              Collection views
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-pink-500 bg-gradient-to-br from-pink-50 to-pink-100 dark:from-pink-950 dark:to-pink-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Avg Engagement
            </CardTitle>
            <Heart className="h-4 w-4 text-pink-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pink-700 dark:text-pink-300">
              {Math.round(
                collectionsData.reduce((sum, c) => sum + c.engagement, 0) /
                  collectionsData.length
              )}
              %
            </div>
            <p className="text-xs text-pink-600 dark:text-pink-400">
              User engagement
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters Section */}
      <Card className="border-2 border-dashed border-emerald-200 dark:border-emerald-800 bg-gradient-to-r from-emerald-50/50 to-teal-50/50 dark:from-emerald-950/50 dark:to-teal-950/50">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
            Filters & Analytics
          </CardTitle>
          <CardDescription>
            Filter collections and analyze performance metrics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px] border-emerald-200 focus:border-emerald-400">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="private">Private</SelectItem>
                <SelectItem value="external">External</SelectItem>
              </SelectContent>
            </Select>

            {/* Priority Filter */}
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-full sm:w-[180px] border-emerald-200 focus:border-emerald-400">
                <SelectValue placeholder="Filter by priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="1">Priority 1</SelectItem>
                <SelectItem value="2">Priority 2</SelectItem>
                <SelectItem value="3">Priority 3</SelectItem>
                <SelectItem value="4">Priority 4</SelectItem>
              </SelectContent>
            </Select>

            {/* Sort By */}
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full sm:w-[180px] border-emerald-200 focus:border-emerald-400">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="priority">Priority</SelectItem>
                <SelectItem value="title">Title</SelectItem>
                <SelectItem value="items">Items Count</SelectItem>
                <SelectItem value="engagement">Engagement</SelectItem>
                <SelectItem value="created">Created Date</SelectItem>
              </SelectContent>
            </Select>

            {/* Export Button */}
            <Button
              variant="outline"
              className="w-full sm:w-auto ml-auto border-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-950"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Data
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* DataTable */}
      <Card className="shadow-xl border-0 bg-gradient-to-br from-white to-emerald-50/30 dark:from-gray-900 dark:to-emerald-950/30">
        <CardHeader className="bg-gradient-to-r from-emerald-600/10 to-teal-600/10 rounded-t-lg">
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-emerald-600" />
            Collection Management
          </CardTitle>
          <CardDescription>
            {filteredCollections.length} of {collectionsData.length} collections
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <DataTable
            columns={columns}
            data={filteredCollections}
            searchKey="title"
            searchPlaceholder="Search collections..."
          />
        </CardContent>
      </Card>
    </div>
  );
}
