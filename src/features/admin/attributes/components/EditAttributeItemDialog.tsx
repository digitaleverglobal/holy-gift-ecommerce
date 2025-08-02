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

// Validation schema for attribute item
const attributeItemValidationSchema = z.object({
  item_name: z
    .string()
    .min(1, "Item name is required")
    .max(30, "Item name must be less than 30 characters"),
});

type AttributeItemInput = z.infer<typeof attributeItemValidationSchema>;

interface AttributeItem {
  _id: number;
  attribute_id: number;
  item_name: string;
  created_at: string;
  updated_at: string;
}

interface EditAttributeItemDialogProps {
  attributeItem: AttributeItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    data: AttributeItemInput & { _id: number; attribute_id: number }
  ) => void;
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
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));
      console.log("Updated attribute item data:", data);
      onSubmit({
        ...data,
        _id: attributeItem._id,
        attribute_id: attributeItem.attribute_id,
      });
    } catch (error) {
      console.error("Error updating attribute item:", error);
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
                    <Input placeholder="e.g., Red, Large, Cotton" {...field} />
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
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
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
