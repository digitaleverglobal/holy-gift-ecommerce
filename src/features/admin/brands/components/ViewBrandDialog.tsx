"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Calendar, ImageIcon, FileText, Hash, Globe, Star } from "lucide-react";

interface Brand {
  _id: number;
  title: string;
  translation?: string;
  priority: number;
  description?: string;
  image?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface ViewBrandDialogProps {
  brand: Brand | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ViewBrandDialog({
  brand,
  open,
  onOpenChange,
}: ViewBrandDialogProps) {
  if (!brand) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="min-w-1/2 max-h-[90vh] overflow-y-auto hide-scrollbar">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {brand.title}
            {brand.translation && (
              <span className="text-muted-foreground">
                ({brand.translation})
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Image */}
          {brand.image && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <ImageIcon className="h-4 w-4" />
                Brand Logo
              </div>
              <img
                src={brand.image || "/placeholder.svg"}
                alt={brand.title}
                className="w-full max-w-md rounded-lg border object-cover"
              />
            </div>
          )}

          {/* Basic Info */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Star className="h-4 w-4" />
                Priority
              </div>
              <Badge variant="outline" className="font-mono">
                #{brand.priority}
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Hash className="h-4 w-4" />
                Status
              </div>
              <Badge
                variant={brand.status === "active" ? "default" : "secondary"}
                className="capitalize"
              >
                {brand.status}
              </Badge>
            </div>

            {brand.translation && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Globe className="h-4 w-4" />
                  Translation
                </div>
                <p className="text-sm text-muted-foreground">
                  {brand.translation}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Calendar className="h-4 w-4" />
                Created
              </div>
              <p className="text-sm text-muted-foreground">
                {new Date(brand.createdAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          </div>

          {/* Description */}
          {brand.description && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Description</h4>
              <div
                className="prose prose-sm max-w-none text-muted-foreground"
                dangerouslySetInnerHTML={{ __html: brand.description }}
              />
            </div>
          )}

          {/* Timestamps */}
          <div className="pt-4 border-t">
            <div className="grid gap-2 text-xs text-muted-foreground">
              <div>
                <span className="font-medium">Created:</span>{" "}
                {new Date(brand.createdAt).toLocaleString()}
              </div>
              <div>
                <span className="font-medium">Updated:</span>{" "}
                {new Date(brand.updatedAt).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
