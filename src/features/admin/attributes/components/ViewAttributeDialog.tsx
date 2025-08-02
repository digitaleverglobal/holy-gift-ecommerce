"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Calendar, Tag, Hash } from "lucide-react";

interface Attribute {
  _id: number;
  attribute_name: string;
  created_at: string;
  updated_at: string;
}

interface AttributeItem {
  _id: number;
  attribute_id: number;
  item_name: string;
  created_at: string;
  updated_at: string;
}

interface ViewAttributeDialogProps {
  attribute: Attribute | null;
  attributeItems: AttributeItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ViewAttributeDialog({
  attribute,
  attributeItems,
  open,
  onOpenChange,
}: ViewAttributeDialogProps) {
  if (!attribute) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="h-5 w-5" />
            {attribute.attribute_name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Info */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Hash className="h-4 w-4" />
                Attribute ID
              </div>
              <Badge variant="outline" className="font-mono">
                #{attribute._id}
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Calendar className="h-4 w-4" />
                Created
              </div>
              <p className="text-sm text-muted-foreground">
                {new Date(attribute.created_at).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          </div>

          {/* Attribute Items */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-semibold">Attribute Items</h4>
              <Badge variant="secondary">{attributeItems.length} items</Badge>
            </div>

            {attributeItems.length > 0 ? (
              <div className="grid gap-3">
                {attributeItems.map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{item.item_name}</p>
                      <p className="text-sm text-muted-foreground">
                        Created {new Date(item.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge variant="outline" className="font-mono text-xs">
                      #{item._id}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Tag className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No items added to this attribute yet.</p>
              </div>
            )}
          </div>

          {/* Timestamps */}
          <div className="pt-4 border-t">
            <div className="grid gap-2 text-xs text-muted-foreground">
              <div>
                <span className="font-medium">Created:</span>{" "}
                {new Date(attribute.created_at).toLocaleString()}
              </div>
              <div>
                <span className="font-medium">Updated:</span>{" "}
                {new Date(attribute.updated_at).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
