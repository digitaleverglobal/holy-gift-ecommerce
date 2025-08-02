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
  _id: number | string;
  title?: string;
  attribute_name?: string;
  item_name?: string;
}

interface DeleteConfirmDialogProps {
  item: Item | null;
  itemType: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  extraWarning?: string;
}

export function DeleteConfirmDialog({
  item,
  itemType,
  open,
  onOpenChange,
  onConfirm,
  extraWarning,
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
            {extraWarning && (
              <>
                <br />
                <br />
                <span className="text-destructive font-medium">
                  {extraWarning}
                </span>
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="cursor-pointer">
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer"
          >
            Delete {itemType.charAt(0).toUpperCase() + itemType.slice(1)}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
