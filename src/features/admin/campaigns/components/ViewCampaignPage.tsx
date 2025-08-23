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
  ImageIcon,
} from "lucide-react";
import Link from "next/link";
import { Campaign } from "../types/campaign.types";

interface ViewCampaignPageProps {
  campaign: Campaign;
}

export default function ViewCampaignPage({ campaign }: ViewCampaignPageProps) {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin/promotion-management/campaign/campaign-list">
          <Button
            variant="outline"
            size="icon"
            className="border-purple-200 hover:bg-purple-50 bg-transparent"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            View Campaign
          </h1>
          <p className="text-muted-foreground">
            Details of your marketing campaign
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Campaign Information */}
        <div className="lg:col-span-2 space-y-6 ">
          <Card className="border-2 border-purple-100 dark:border-purple-900 bg-purple-50 h-full">
            <CardHeader className="rounded-t-lg">
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-purple-600" />
                Campaign Information
              </CardTitle>
              <CardDescription>Details about your campaign</CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div>
                <h3 className="text-sm font-medium text-purple-600 dark:text-purple-400 flex items-center gap-2">
                  Campaign Title
                </h3>
                <p className="text-lg font-semibold">{campaign.title}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-green-600 dark:text-green-400 flex items-center gap-2">
                  Status
                </h3>
                <Badge
                  variant={
                    campaign.status === "active" ? "default" : "secondary"
                  }
                  className="text-xs capitalize"
                >
                  {campaign.status}
                </Badge>
              </div>
              <div>
                <h3 className="text-sm font-medium text-pink-600 dark:text-pink-400 flex items-center gap-2">
                  Description
                </h3>
                <div
                  className="prose prose-sm max-w-none border-2 border-purple-100 rounded-lg p-4 bg-white dark:bg-gray-900"
                  dangerouslySetInnerHTML={{
                    __html: campaign.description || "No description",
                  }}
                />
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                  Created
                </h3>
                <p className="text-sm">
                  {new Date(campaign.created_at).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2">
                  Updated
                </h3>
                <p className="text-sm">
                  {new Date(campaign.updated_at).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Image Section */}
        <div className="space-y-6">
          {/* Campaign Image */}
          <Card className="border-2 border-dashed border-purple-200 bg-purple-50 dark:border-purple-800 bg-gradient-to-br from-purple-50/50 to-pink-50/50 dark:from-purple-950/50 dark:to-pink-950/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Camera className="h-5 w-5 text-purple-600" />
                Campaign Image
              </CardTitle>
              <CardDescription>Main campaign image</CardDescription>
            </CardHeader>
            <CardContent>
              {campaign.photo ? (
                <img
                  src={campaign.photo}
                  alt="Campaign image"
                  className="w-full h-48 object-cover rounded-lg border-2 border-purple-200"
                />
              ) : (
                <div className="border-2 border-dashed border-purple-200 rounded-lg p-8 text-center bg-white dark:bg-gray-900">
                  <ImageIcon className="mx-auto h-12 w-12 text-purple-400 mb-4" />
                  <p className="text-sm font-medium text-purple-600 dark:text-purple-400">
                    No campaign image
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Cover Image */}
          <Card className="border-2 border-dashed bg-purple-50 border-pink-200 dark:border-pink-800 bg-gradient-to-br from-pink-50/50 to-purple-50/50 dark:from-pink-950/50 dark:to-purple-950/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Upload className="h-5 w-5 text-pink-600" />
                Cover Image
              </CardTitle>
              <CardDescription>Cover image for the campaign</CardDescription>
            </CardHeader>
            <CardContent>
              {campaign.cover_photo ? (
                <img
                  src={campaign.cover_photo}
                  alt="Cover image"
                  className="w-full h-32 object-cover rounded-lg border-2 border-pink-200"
                />
              ) : (
                <div className="border-2 border-dashed border-pink-200 rounded-lg p-6 text-center bg-white dark:bg-gray-900">
                  <Upload className="mx-auto h-10 w-10 text-pink-400 mb-3" />
                  <p className="text-sm font-medium text-pink-600 dark:text-pink-400">
                    No cover image
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
