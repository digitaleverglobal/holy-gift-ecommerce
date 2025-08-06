"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Item {
  _id: string;
  title?: string;
  slug: string;
  short_description?: string;
  description?: string;
  image_url?: string;
  createdAt: string;
  updatedAt: string;
  attribute_name?: string;
  item_name?: string;
}

interface DeleteConfirmDialogProps {
  item: any | null;
  itemType: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  extraMessage?: string;
}

export function DeleteConfirmDialog({
  item,
  itemType,
  open,
  onOpenChange,
  onConfirm,
  extraMessage,
}: DeleteConfirmDialogProps) {
  if (!item) return null;

  const itemName =
    item.title || item.attribute_name || item.item_name || "Unknown";

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete the{" "}
            {itemType} <span className="font-semibold">"{itemName}"</span> and
            remove all associated data.
            {extraMessage && (
              <>
                <br />
                <br />
                <span className="text-destructive font-medium">
                  {extraMessage}
                </span>
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Delete {itemType.charAt(0).toUpperCase() + itemType.slice(1)}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
