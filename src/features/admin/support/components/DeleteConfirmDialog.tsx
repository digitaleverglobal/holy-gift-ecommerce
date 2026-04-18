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

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete and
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
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            Delete {itemType.charAt(0).toUpperCase() + itemType.slice(1)}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
