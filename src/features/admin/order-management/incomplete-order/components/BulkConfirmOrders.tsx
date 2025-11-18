"use client";

import React, { useState } from "react";
import { Table } from "@tanstack/react-table";
import { useIncompleteOrderFilterStore } from "../utils/incomplete-filter-store";
import { IIncompleteOrderDoc } from "../utils/interface";
import api from "@/lib/api";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";
import { ICustomerDoc } from "@/features/admin/customer/types/customerType";
import { IProductVariant } from "@/features/admin/products/schema/productVariant.schema";
import { IProduct } from "@/features/admin/products/schema/product.schema";
import mongoose from "mongoose";

const BulkConfirmOrders = ({
  table,
}: {
  table: Table<IIncompleteOrderDoc>;
}) => {
  const { selectedRows, setSelectedRows } = useIncompleteOrderFilterStore();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const handleConfirm = async () => {
    if (selectedRows.length === 0) {
      toast.error("Please select at least one order to confirm.");
      return;
    }

    try {
      setLoading(true);

      // Build complete order objects from selectedRows - same format as single confirm
      const orders = selectedRows.map((incompleteOrder) => {
        // Type guard for customer
        const customer =
          incompleteOrder.customer &&
          typeof incompleteOrder.customer === "object" &&
          "name" in incompleteOrder.customer
            ? (incompleteOrder.customer as ICustomerDoc)
            : null;

        // Type guard for product variant
        const variant =
          incompleteOrder.product_variant_id &&
          typeof incompleteOrder.product_variant_id === "object" &&
          "regular_price" in incompleteOrder.product_variant_id
            ? (incompleteOrder.product_variant_id as IProductVariant & {
                product_id: mongoose.Types.ObjectId | IProduct;
              })
            : null;

        // Type guard for product
        const product =
          variant &&
          variant.product_id &&
          typeof variant.product_id === "object" &&
          "title" in variant.product_id
            ? (variant.product_id as IProduct)
            : null;

        return {
          mobile: incompleteOrder.phone,
          name: customer?.name || "",
          address: incompleteOrder.address || "",
          district: incompleteOrder.city || "",
          thana: incompleteOrder.thana || "",
          areaVillage: incompleteOrder.area_village || "",
          orderSource: incompleteOrder.order_source,
          products: [
            {
              productId: product?._id?.toString() || "",
              variantId: variant?._id?.toString() || "",
              title: product?.title || "Product",
              quantity: incompleteOrder.quantity || 1,
              unitPrice: variant?.regular_price || 0,
            },
          ],
          orderStatus: "confirmed",
          date: new Date().toISOString(),
          subtotal:
            (variant?.regular_price || 0) * (incompleteOrder.quantity || 1),
          discountAmount: 0,
          discountType: "amount" as const,
          grandTotal:
            (variant?.regular_price || 0) * (incompleteOrder.quantity || 1),
          advancePayment: 0,
          courierChargedToMe: 0,
          incomplete_id: incompleteOrder._id?.toString() || "",
        };
      });

      const response = await api.post(
        "/order-management/incomplete-order/bulk-confirm",
        {
          orders: orders,
        }
      );

      toast.success(
        response.data?.data?.message || "Orders confirmed successfully."
      );
      router.refresh();
      table.resetRowSelection();
      setSelectedRows([]);
    } catch (error: any) {
      console.error("Confirm error:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to confirm orders."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          className="mt-4"
          variant="default"
          disabled={selectedRows.length === 0}
        >
          <CheckCircle className="mr-2 h-4 w-4" />
          Confirm Selected
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm Orders</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to confirm {selectedRows.length} selected
            order(s)? This will mark them as confirmed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <Button
            onClick={async () => {
              await handleConfirm();
              setOpen(false);
            }}
            disabled={loading}
            className="flex items-center gap-2"
          >
            {loading && (
              <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            )}
            {loading ? "Confirming..." : "Yes, Confirm"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default BulkConfirmOrders;
