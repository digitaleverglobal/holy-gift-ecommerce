"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ArrowLeft,
  Edit,
  FileText,
  Image,
  Video,
  Calendar,
  ExternalLink,
  Eye,
} from "lucide-react";
import Link from "next/link";
import { IStaticPage } from "../types/static-page.types";
import { getFullUrl } from "@/lib/uploadToCloud";

interface ViewStaticPageProps {
  pageData: IStaticPage;
}

export default function ViewStaticPage({ pageData }: ViewStaticPageProps) {
  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className=" mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {pageData.page_title}
            </h1>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span>Slug: /{pageData.slug}</span>
              <Badge variant={pageData.is_active ? "default" : "secondary"}>
                {pageData.is_active ? "Active" : "Inactive"}
              </Badge>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/admin/content-management/static-pages/edit/${pageData._id}`}
          >
            <Button>
              <Edit className="w-4 h-4 mr-2" />
              Edit Page
            </Button>
          </Link>
          {pageData.is_active && (
            <Button variant="outline" asChild>
              <a
                href={`/pages/${pageData.slug}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                View Live
              </a>
            </Button>
          )}
        </div>
      </div>

      {/* Page Information */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Content Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Content Preview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className="prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: pageData.content }}
              />
            </CardContent>
          </Card>

          {/* Media */}
          {(pageData.cover_image || pageData.video_url) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Image className="w-5 h-5" />
                  Media
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {pageData.cover_image && (
                  <div>
                    <h4 className="text-sm font-medium mb-2">Cover Image</h4>
                    <div className="border rounded-lg overflow-hidden">
                      <img
                        src={
                          getFullUrl(pageData.cover_image) || "/placeholder.jpg"
                        }
                        alt={pageData.page_title}
                        className="w-full h-48 object-cover"
                        onError={(e) => {
                          e.currentTarget.src = "/placeholder.jpg";
                        }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 break-all">
                      {pageData.cover_image}
                    </p>
                  </div>
                )}

                {pageData.video_url && (
                  <div>
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                      <Video className="w-4 h-4" />
                      Video URL
                    </h4>
                    <div className="p-3 bg-muted rounded-lg">
                      <a
                        href={pageData.video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 text-sm break-all"
                      >
                        {pageData.video_url}
                      </a>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Page Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Page Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1">
                  Status
                </h4>
                <Badge variant={pageData.is_active ? "default" : "secondary"}>
                  {pageData.is_active ? "Active" : "Inactive"}
                </Badge>
              </div>

              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1">
                  Slug
                </h4>
                <p className="text-sm font-mono bg-muted px-2 py-1 rounded">
                  /{pageData.slug}
                </p>
              </div>

              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1">
                  Created At
                </h4>
                <p className="text-sm flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  {formatDate(pageData.created_at)}
                </p>
              </div>

              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1">
                  Last Updated
                </h4>
                <p className="text-sm flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  {formatDate(pageData.updated_at)}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* SEO Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Eye className="w-5 h-5" />
                SEO Preview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg p-4 bg-white">
                <h3 className="text-blue-600 text-lg font-medium mb-1 truncate">
                  {pageData.page_title}
                </h3>
                <p className="text-green-700 text-sm mb-2">
                  yoursite.com/{pageData.slug}
                </p>
                <p className="text-gray-600 text-sm line-clamp-2">
                  {pageData.content.replace(/<[^>]*>/g, "").substring(0, 160)}
                  ...
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
