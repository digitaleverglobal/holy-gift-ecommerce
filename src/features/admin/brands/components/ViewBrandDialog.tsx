"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  ImageIcon,
  FileText,
  Hash,
  Globe,
  Star,
  Clock,
} from "lucide-react";
import { Brand } from "../lib/api/brandService";
import Image from "next/image";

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
      <DialogContent className="min-w-1/2 max-h-[90vh] overflow-y-auto">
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
              <Image
                src={brand.image || "/placeholder.svg"}
                height={100}
                width={100}
                alt={brand.title}
                className="w-32 max-w-md rounded-lg border object-cover"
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
            {/* <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Hash className="h-4 w-4" />
                Brand ID
              </div>
              <Badge variant="outline" className="font-mono">
                #{brand._id}
              </Badge>
            </div> */}
          </div>

          {/* Description */}
          {brand.description && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Description</h4>
              <div className="p-3 border rounded-lg bg-muted/50">
                <div
                  className="prose prose-sm max-w-none text-muted-foreground leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: brand.description }}
                />
              </div>
            </div>
          )}

          {/* Timestamps */}
          <div className="pt-4 border-t">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Clock className="h-4 w-4" />
                  Created
                </div>
                <p className="text-sm text-muted-foreground">
                  {new Date(brand.created_at).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Clock className="h-4 w-4" />
                  Last Updated
                </div>
                <p className="text-sm text-muted-foreground">
                  {new Date(brand.updated_at).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
