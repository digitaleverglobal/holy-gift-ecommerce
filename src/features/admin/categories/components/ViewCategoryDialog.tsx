"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Calendar, ImageIcon, FileText, Hash } from "lucide-react";
import Image from "next/image";
import { ICategory } from "../types/categoryType";

interface ViewCategoryDialogProps {
  category: ICategory | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ViewCategoryDialog({
  category,
  open,
  onOpenChange,
}: ViewCategoryDialogProps) {
  if (!category) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="min-w-1/2 max-h-[90vh] overflow-y-auto hide-scrollbar">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {category.title}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Image */}
          {category.image_url && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <ImageIcon className="h-4 w-4" />
                Image
              </div>
              <Image
                src={category.image_url || "/placeholder.svg"}
                alt={category.title}
                width={200}
                height={200}
                className="w-full h-56 max-w-md rounded-lg border object-cover"
              />
            </div>
          )}

          {/* Basic Info */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Hash className="h-4 w-4" />
                Slug
              </div>
              <Badge variant="secondary" className="font-mono">
                {category.slug}
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Calendar className="h-4 w-4" />
                Created
              </div>
              <p className="text-sm text-muted-foreground">
                {new Date(category.createdAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          </div>

          {/* Short Description */}
          {category.short_description && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Short Description</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {category.short_description}
              </p>
            </div>
          )}

          {/* Description */}
          {category.description && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Description</h4>
              <div
                className="prose prose-sm max-w-none text-muted-foreground"
                dangerouslySetInnerHTML={{ __html: category.description }}
              />
            </div>
          )}

          {/* Timestamps */}
          <div className="pt-4 border-t">
            <div className="grid gap-2 text-xs text-muted-foreground">
              <div>
                <span className="font-medium">Created:</span>{" "}
                {new Date(category.createdAt).toLocaleString()}
              </div>
              <div>
                <span className="font-medium">Updated:</span>{" "}
                {new Date(category.updatedAt).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
