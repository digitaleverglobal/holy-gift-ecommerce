"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { IHighlightProductType } from "../types";

interface DeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  highlightType: IHighlightProductType;
}

export function DeleteConfirmDialog({
  open,
  onOpenChange,
  highlightType,
}: DeleteConfirmDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleDelete = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `/api/admin/highlight-product-types/${highlightType._id}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!result.status) {
        toast.error(result.message || "Failed to delete highlight type");
        return;
      }

      toast.success("Highlight type deleted successfully");
      onOpenChange(false);
      router.refresh();
    } catch (error) {
      console.error("Error deleting highlight type:", error);
      toast.error("Failed to delete highlight type");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Delete Highlight Type</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete "{highlightType.title}"? This action
            cannot be undone. All associated products will also be removed from
            this highlight type.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isLoading}
          >
            {isLoading ? "Deleting..." : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
