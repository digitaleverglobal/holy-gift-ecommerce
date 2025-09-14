"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Calendar, Tag, Hash, Clock } from "lucide-react";
import { Attribute, AttributeItem } from "../types/attribute.types";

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
          {/* Attribute Items */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-semibold">Attribute Items</h4>
              <Badge variant="secondary">{attributeItems.length} items</Badge>
            </div>
            {attributeItems.length > 0 ? (
              <div className="grid gap-3 grid-cols-3">
                {attributeItems.map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors bg-emerald-100 w-full"
                  >
                    <div>
                      <p className="font-medium">{item.item_name}</p>
                      <p className="text-sm text-muted-foreground">
                        Created {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                    </div>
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
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Clock className="h-4 w-4" />
                  Created
                </div>
                <p className="text-sm text-muted-foreground">
                  {new Date(attribute.createdAt ?? "").toLocaleDateString(
                    "en-US",
                    {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    }
                  )}
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Clock className="h-4 w-4" />
                  Last Updated
                </div>
                <p className="text-sm text-muted-foreground">
                  {new Date(attribute.updatedAt ?? "").toLocaleDateString(
                    "en-US",
                    {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    }
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
