"use client";

import { useState } from "react";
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

interface AddAttributeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: AttributeInput) => void;
}

export function AddAttributeDialog({
  open,
  onOpenChange,
  onSubmit,
}: AddAttributeDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<AttributeInput>({
    resolver: zodResolver(attributeValidationSchema),
    defaultValues: {
      attribute_name: "",
    },
  });

  const handleSubmit = async (data: AttributeInput) => {
    setIsSubmitting(true);
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));
      console.log("Form data submitted:", data);
      onSubmit(data);
      form.reset();
    } catch (error) {
      console.error("Error submitting attribute:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      form.reset();
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Attribute</DialogTitle>
          <DialogDescription>
            Create a new product attribute that can have multiple items.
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
                onClick={() => handleOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isSubmitting ? "Creating..." : "Create Attribute"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
