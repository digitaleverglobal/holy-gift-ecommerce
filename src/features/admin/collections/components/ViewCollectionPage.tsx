"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  FileText,
  Camera,
  Upload,
  Palette,
  Eye,
  Package,
  ExternalLink,
  Star,
  Layers,
  Heart,
} from "lucide-react";
import Link from "next/link";
import { Collection } from "../types/collection.types";

interface ViewCollectionPageProps {
  collection: Collection;
}

export default function ViewCollectionPage({
  collection,
}: ViewCollectionPageProps) {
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

  const statusConfig = getStatusConfig(collection.status);
  const StatusIcon = statusConfig.icon;

  const formatDate = (date: string | Date) => {
    const dateObj = typeof date === "string" ? new Date(date) : date;
    return dateObj.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("en-US").format(num);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin/promotion-management/collection/collection-list">
          <Button
            variant="outline"
            size="icon"
            className="border-emerald-200 hover:bg-emerald-50 bg-transparent"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
            View Collection: {collection.title}
          </h1>
          <p className="text-muted-foreground">
            Details of your product collection
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Collection Information */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-2 border-emerald-100 dark:border-emerald-900 bg-emerald-50">
            <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950 dark:to-teal-950 rounded-t-lg">
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-emerald-600" />
                Collection Information
              </CardTitle>
              <CardDescription>Details about your collection</CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div>
                <h3 className="text-sm font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                  <Layers className="h-4 w-4" />
                  Collection Title
                </h3>
                <p className="text-lg font-semibold">{collection.title}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-blue-600 dark:text-blue-400 flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Translation
                </h3>
                <p className="text-lg">{collection.translation}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-yellow-600 dark:text-yellow-400 flex items-center gap-2">
                  <Star className="h-4 w-4" />
                  Priority
                </h3>
                <p className="text-lg">Priority {collection.priority}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-green-600 dark:text-green-400 flex items-center gap-2">
                  <StatusIcon className="h-4 w-4" />
                  Status
                </h3>
                <Badge
                  variant={statusConfig.variant}
                  className="text-sm capitalize"
                >
                  {statusConfig.label}
                </Badge>
              </div>
              <div>
                <h3 className="text-sm font-medium text-teal-600 dark:text-teal-400 flex items-center gap-2">
                  <Palette className="h-4 w-4" />
                  Description
                </h3>
                <div
                  className="prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{
                    __html: collection.description ?? "",
                  }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Performance Metrics */}
          {/* <Card className="border-2 border-emerald-100 dark:border-emerald-900 bg-emerald-50">
            <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950 dark:to-teal-950 rounded-t-lg">
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-emerald-600" />
                Performance Metrics
              </CardTitle>
              <CardDescription>Collection performance overview</CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-blue-500" />
                <span className="text-sm font-medium">
                  {formatNumber(collection.views)} Views
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-red-500" />
                <span className="text-sm font-medium">
                  {collection.}% Engagement
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-emerald-500" />
                <span className="text-sm font-medium">
                  {collection.items} Items
                </span>
              </div>
            </CardContent>
          </Card> */}
        </div>

        {/* Images and Metadata */}
        <div className="space-y-6">
          {/* Collection Image */}
          <Card className="border-2 border-dashed border-emerald-200 dark:border-emerald-800 bg-gradient-to-br from-emerald-50/50 to-teal-50/50 dark:from-emerald-950/50 dark:to-teal-950/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Camera className="h-5 w-5 text-emerald-600" />
                Collection Image
              </CardTitle>
              <CardDescription>Main collection image</CardDescription>
            </CardHeader>
            <CardContent>
              {collection.image ? (
                <img
                  src={collection.image}
                  alt="Collection image"
                  className="w-full h-48 object-cover rounded-lg border-2 border-emerald-200"
                />
              ) : (
                <div className="w-full h-48 rounded-lg border-2 border-emerald-200 bg-emerald-50 flex items-center justify-center">
                  <Camera className="h-12 w-12 text-emerald-400" />
                  <p className="text-sm text-muted-foreground ml-2">
                    No image uploaded
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Cover Image */}
          <Card className="border-2 border-dashed border-teal-200 dark:border-teal-800 bg-gradient-to-br from-teal-50/50 to-emerald-50/50 dark:from-teal-950/50 dark:to-emerald-950/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Upload className="h-5 w-5 text-teal-600" />
                Cover Image
              </CardTitle>
              <CardDescription>Collection cover image</CardDescription>
            </CardHeader>
            <CardContent>
              {collection.cover_photo ? (
                <img
                  src={collection.cover_photo}
                  alt="Cover image"
                  className="w-full h-32 object-cover rounded-lg border-2 border-teal-200"
                />
              ) : (
                <div className="w-full h-32 rounded-lg border-2 border-teal-200 bg-teal-50 flex items-center justify-center">
                  <Upload className="h-10 w-10 text-teal-400" />
                  <p className="text-sm text-muted-foreground ml-2">
                    No cover image uploaded
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Metadata */}
          <Card className="border-2 border-emerald-100 dark:border-emerald-900 bg-emerald-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileText className="h-5 w-5 text-emerald-600" />
                Metadata
              </CardTitle>
              <CardDescription>Additional collection details</CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div>
                <h3 className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                  Created
                </h3>
                <p className="text-sm">{formatDate(collection.created_at)}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                  Last Updated
                </h3>
                <p className="text-sm">{formatDate(collection.updated_at)}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-4 pt-6 border-t border-emerald-100">
        <Link href="/admin/promotion-management/collection/collection-list">
          <Button
            variant="outline"
            className="border-emerald-200 hover:bg-emerald-50 bg-transparent"
          >
            Back to Collections
          </Button>
        </Link>
        <Link
          href={`/admin/promotion-management/collection/edit/${collection._id}`}
        >
          <Button className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-lg hover:shadow-xl transition-all duration-300">
            Edit Collection
          </Button>
        </Link>
      </div>
    </div>
  );
}
