"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updateAttributeItem } from "../lib/api/attributeService";
import {
  AttributeItem,
  UpdateAttributeItemData,
} from "../types/attribute.types";

// Validation schema for attribute item
const attributeItemValidationSchema = z.object({
  item_name: z
    .string()
    .min(1, "Item name is required")
    .max(30, "Item name must be less than 30 characters"),
});

type AttributeItemInput = z.infer<typeof attributeItemValidationSchema>;

interface EditAttributeItemDialogProps {
  attributeItem: AttributeItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
}

export function EditAttributeItemDialog({
  attributeItem,
  open,
  onOpenChange,
  onSubmit,
}: EditAttributeItemDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<AttributeItemInput>({
    resolver: zodResolver(attributeItemValidationSchema),
    defaultValues: {
      item_name: "",
    },
  });

  // Update form when attribute item changes
  useEffect(() => {
    if (attributeItem) {
      form.reset({
        item_name: attributeItem.item_name,
      });
    }
  }, [attributeItem, form]);

  const handleSubmit = async (data: AttributeItemInput) => {
    if (!attributeItem) return;

    setIsSubmitting(true);
    try {
      const submitData: UpdateAttributeItemData = {
        item_name: data.item_name,
      };

      await updateAttributeItem(attributeItem._id, submitData);
      onSubmit();
      toast.success("Attribute item updated successfully");
    } catch (error: any) {
      console.error("Error updating attribute item:", error);
      toast.error(
        error.response?.data?.error.message || "Failed to update item"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!attributeItem) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Attribute Item</DialogTitle>
          <DialogDescription>
            Update the item name. Changes will be saved immediately.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="item_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Item Name *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Red, Large, Cotton"
                      {...field}
                      className="cursor-pointer"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="cursor-pointer"
              >
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isSubmitting ? "Updating..." : "Update Item"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
