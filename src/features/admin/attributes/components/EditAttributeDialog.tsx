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

// Validation schema for attribute
const attributeValidationSchema = z.object({
  attribute_name: z
    .string()
    .min(1, "Attribute name is required")
    .max(50, "Attribute name must be less than 50 characters")
    .regex(
      /^[a-zA-Z\s]+$/,
      "Attribute name can only contain letters and spaces"
    ),
});

type AttributeInput = z.infer<typeof attributeValidationSchema>;

interface Attribute {
  _id: number;
  attribute_name: string;
  created_at: string;
  updated_at: string;
}

interface EditAttributeDialogProps {
  attribute: Attribute | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: AttributeInput & { _id: number }) => void;
}

export function EditAttributeDialog({
  attribute,
  open,
  onOpenChange,
  onSubmit,
}: EditAttributeDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<AttributeInput>({
    resolver: zodResolver(attributeValidationSchema),
    defaultValues: {
      attribute_name: "",
    },
  });

  // Update form when attribute changes
  useEffect(() => {
    if (attribute) {
      form.reset({
        attribute_name: attribute.attribute_name,
      });
    }
  }, [attribute, form]);

  const handleSubmit = async (data: AttributeInput) => {
    if (!attribute) return;

    setIsSubmitting(true);
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));
      console.log("Updated attribute data:", data);
      onSubmit({ ...data, _id: attribute._id });
    } catch (error) {
      console.error("Error updating attribute:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!attribute) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Attribute</DialogTitle>
          <DialogDescription>
            Update the attribute name. Changes will be saved immediately.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="attribute_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Attribute Name *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Color, Size, Material"
                      {...field}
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
                {isSubmitting ? "Updating..." : "Update Attribute"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
