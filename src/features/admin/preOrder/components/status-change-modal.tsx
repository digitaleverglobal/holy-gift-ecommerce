"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, FileText } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { updatePreOrder } from "../lib/api/preOrderClient";

const statusChangeSchema = z.object({
  followup_status: z.enum(["pending", "contacted", "closed", "lost"]),
  followup_notes: z.string().optional(),
});

type StatusChangeFormData = z.infer<typeof statusChangeSchema>;

interface StatusChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  preOrder: {
    _id: string;
    invoice_id: string;
    followup_status: string;
    followup_notes?: string;
  } | null;
  onSuccess: () => void;
}

const statusOptions = [
  { value: "pending", label: "🟡 Pending", description: "Awaiting followup" },
  {
    value: "contacted",
    label: "🔵 Contacted",
    description: "Customer has been contacted",
  },
  {
    value: "closed",
    label: "🟢 Closed",
    description: "Successfully converted or completed",
  },
  {
    value: "lost",
    label: "🔴 Lost",
    description: "Customer not interested or unreachable",
  },
];

export function StatusChangeModal({
  isOpen,
  onClose,
  preOrder,
  onSuccess,
}: StatusChangeModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<StatusChangeFormData>({
    resolver: zodResolver(statusChangeSchema),
    defaultValues: {
      followup_status: (preOrder?.followup_status as any) || "pending",
      followup_notes: preOrder?.followup_notes || "",
    },
  });

  // Reset form when preOrder changes
  React.useEffect(() => {
    if (preOrder) {
      form.reset({
        followup_status: (preOrder.followup_status as any) || "pending",
        followup_notes: preOrder.followup_notes || "",
      });
    }
  }, [preOrder, form]);

  const onSubmit = async (data: StatusChangeFormData) => {
    if (!preOrder) return;

    setIsSubmitting(true);
    try {
      const response = await updatePreOrder(preOrder._id, {
        followup_status: data.followup_status,
        followup_notes: data.followup_notes,
      });

      if (response.success) {
        toast.success("Pre-order status updated successfully");
        onSuccess();
        onClose();
      } else {
        toast.error("Failed to update pre-order status");
      }
    } catch (error: any) {
      console.error("Error updating pre-order status:", error);
      toast.error(error.message || "Failed to update pre-order status");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  if (!preOrder) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-600" />
            Change Pre-order Status
          </DialogTitle>
          <DialogDescription>
            Update the followup status for pre-order #{preOrder.invoice_id}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="followup_status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New Status</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select new status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {statusOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <div className="flex flex-col">
                            <span>{option.label}</span>
                            <span className="text-xs text-muted-foreground">
                              {option.description}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="followup_notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Update Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Add notes about this status change..."
                      className="resize-none"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="min-w-[100px]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Status"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
