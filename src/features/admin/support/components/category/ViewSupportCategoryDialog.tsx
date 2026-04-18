"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Calendar, Tag } from "lucide-react";
import { SupportCategory } from "../../types/supportCategoryTypes";

interface ViewSupportCategoryDialogProps {
  category: SupportCategory | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ViewSupportCategoryDialog({
  category,
  open,
  onOpenChange,
}: ViewSupportCategoryDialogProps) {
  if (!category) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="h-5 w-5" />
            {category.category_name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Info */}
          <div className="space-y-4">
            <div className="space-y-2 flex ">
              <div className="flex items-center gap-2 text-sm font-medium">
                {/* Status */}
              </div>
              <Badge
                variant={category.status === "active" ? "default" : "secondary"}
                className="capitalize"
              >
                {category.status}
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Calendar className="h-4 w-4" />
                Created
              </div>
              <p className="text-sm text-muted-foreground">
                {category.created_at
                  ? new Date(category.created_at).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "N/A"}
              </p>
            </div>
          </div>

          {/* Timestamps */}
          <div className="pt-4 border-t">
            <div className="grid gap-2 text-xs text-muted-foreground">
              <div>
                <span className="font-medium">Updated:</span>{" "}
                {category.updated_at
                  ? new Date(category.updated_at).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "N/A"}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
