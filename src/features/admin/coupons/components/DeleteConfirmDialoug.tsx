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
import { Coupon } from "../lib/api/couponServices";

interface DeleteConfirmDialogProps {
  coupon: Coupon | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isLoading?: boolean;
}

export function DeleteConfirmDialog({
  coupon,
  open,
  onOpenChange,
  onConfirm,
  isLoading = false,
}: DeleteConfirmDialogProps) {
  if (!coupon) return null;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Are you sure you want to delete this coupon?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete the
            coupon{" "}
            <span className="font-semibold font-mono">
              "{coupon.coupon_code}"
            </span>{" "}
            and remove all associated data.
            {coupon.used_count > 0 && (
              <div className="mt-2 p-2 bg-orange-50 border border-orange-200 rounded">
                <strong>Warning:</strong> This coupon has been used{" "}
                {coupon.used_count} times. Deleting it may affect order history
                and customer records.
              </div>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            className="hover:cursor-pointer"
            disabled={isLoading}
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isLoading}
            className="bg-destructive text-white cursor-pointer hover:bg-destructive/90"
          >
            {isLoading ? "Deleting..." : "Delete Coupon"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
