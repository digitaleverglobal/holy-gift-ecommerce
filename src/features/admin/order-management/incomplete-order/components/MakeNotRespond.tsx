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
import { UserX } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import api from "@/lib/api";

const MakeNotRespond = ({ data }: { data: IIncompleteOrderDoc }) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const handleNotRespond = async () => {
    try {
      setLoading(true);
      const response = await api.patch("/order-management/incomplete-order/status/", {
        id: data._id,
        status: "not_respond",
        notes: "Customer not responding",
      });

      toast.success(response.data?.message || "Order marked as not responding successfully!");
      setOpen(false);
      router.refresh();
    } catch (error: any) {
      console.error("Error updating order:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to update order"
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
          className="p-0 text-purple-600 hover:text-purple-700 hover:bg-purple-50"
          size="sm"
        >
          <UserX className="h-4 w-4 mr-2" />
          Not Responding
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-purple-600 flex items-center gap-2">
            <UserX className="h-5 w-5" />
            Not Responding
          </DialogTitle>
          <DialogDescription className="text-gray-600">
            Are you sure you want to mark this order as not responding? This action can be reversed later.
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
            Cancel
          </Button>
          <Button
            variant="default"
            className="bg-purple-600 hover:bg-purple-700"
            onClick={handleNotRespond}
            disabled={loading}
          >
            {loading ? "Processing..." : "Yes, Mark Not Responding"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default MakeNotRespond;
