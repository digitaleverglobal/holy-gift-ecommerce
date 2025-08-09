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

// Validation schema for purpose
const purposeValidationSchema = z.object({
  purpose: z
    .string()
    .min(1, "Purpose is required")
    .max(50, "Purpose must be less than 50 characters")
    .regex(
      /^[a-zA-Z\s&-]+$/,
      "Purpose can only contain letters, spaces, & and -"
    ),
});

type PurposeInput = z.infer<typeof purposeValidationSchema>;

interface Purpose {
  _id: string;
  purpose: string;
  created_at: string;
  updated_at: string;
}

interface EditPurposeDialogProps {
  purpose: Purpose | null;
  type: "expense" | "income";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: PurposeInput) => Promise<void>;
}

export function EditPurposeDialog({
  purpose,
  type,
  open,
  onOpenChange,
  onSubmit,
}: EditPurposeDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<PurposeInput>({
    resolver: zodResolver(purposeValidationSchema),
    defaultValues: {
      purpose: "",
    },
  });

  useEffect(() => {
    if (purpose) {
      form.reset({
        purpose: purpose.purpose,
      });
    }
  }, [purpose, form]);

  const handleSubmit = async (data: PurposeInput) => {
    setIsSubmitting(true);
    try {
      await onSubmit(data);
      form.reset();
    } catch (error: any) {
      console.error(`Error updating ${type} purpose:`, error);
      toast.error(
        error.response?.data?.message || `Failed to update ${type} purpose`
      );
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

  if (!purpose) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Edit {type === "expense" ? "Expense" : "Income"} Purpose
          </DialogTitle>
          <DialogDescription>
            Update the {type} purpose category name.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="purpose"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Purpose Name *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={`e.g., ${
                        type === "expense"
                          ? "Office Supplies, Marketing"
                          : "Product Sales, Consulting"
                      }`}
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
                onClick={() => handleOpenChange(false)}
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
                {isSubmitting ? "Updating..." : "Update Purpose"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
