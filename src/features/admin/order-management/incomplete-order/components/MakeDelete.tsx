"use client";

import React, { useState } from "react";
import { IIncompleteOrderDoc } from "../utils/interface";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { XCircle } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import api from "@/lib/api";

const MakeDelete = ({ data }: { data: IIncompleteOrderDoc }) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const handleDelete = async () => {
    try {
      setLoading(true);
        const response = await api.patch("/order-management/incomplete-order/status/", {
          id: data._id,
          status: "delete",
          notes: "Order cancelled by admin",
        });
      


      toast.success(response.data?.message || "Order cancelled successfully!");
      setOpen(false);
      router.refresh();
    } catch (error: any) {
      console.error("Error submitting order:", error);
            toast.error(
              error.response?.data?.error?.message || "Failed to submit order"
            );
          } finally {
            setLoading(false);
          }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="ghost" 
          className="p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
          size="sm"
        >
          <XCircle className="h-4 w-4 mr-2" />
          Cancel Order
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-red-600 flex items-center gap-2">
            <XCircle className="h-5 w-5" />
            Cancel Order
          </DialogTitle>
          <DialogDescription className="text-gray-600">
            Are you sure you want to cancel this order? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        {/* Order Details */}
        <div className="bg-gray-50 p-4 rounded-lg space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Customer:</span>
            <span className="text-gray-600">{data.customer?.name || "N/A"}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="font-medium">Phone:</span>
            <span className="text-gray-600">{data.phone}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="font-medium">Product:</span>
            <span className="text-gray-600 text-right">
              {data.product_variant_id?.product_id?.title || "N/A"}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="font-medium">Amount:</span>
            <span className="text-gray-600">৳{data.quantity * data.unit_price}</span>
          </div>
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={loading}
          >
            No, Keep It
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={loading}
          >
            {loading ? "Cancelling..." : "Yes, Cancel"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default MakeDelete;