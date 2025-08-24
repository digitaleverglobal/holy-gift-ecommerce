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
import { toast } from "sonner";
import { createExpensePurpose } from "../../lib/api/expenseService";

// Validation schema for expense purpose
const expensePurposeValidationSchema = z.object({
  purpose: z
    .string()
    .min(1, "Purpose is required")
    .max(50, "Purpose must be less than 50 characters")
    .regex(
      /^[a-zA-Z\s&-]+$/,
      "Purpose can only contain letters, spaces, & and -"
    ),
});

type ExpensePurposeInput = z.infer<typeof expensePurposeValidationSchema>;

interface AddExpensePurposeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
}

export function AddExpensePurposeDialog({
  open,
  onOpenChange,
  onSubmit,
}: AddExpensePurposeDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<ExpensePurposeInput>({
    resolver: zodResolver(expensePurposeValidationSchema),
    defaultValues: {
      purpose: "",
    },
  });

  const handleSubmit = async (data: ExpensePurposeInput) => {
    setIsSubmitting(true);
    try {
      await createExpensePurpose(data);
      form.reset();
      onSubmit();
    } catch (error: any) {
      console.error("Error submitting expense purpose:", error);
      toast.error(
        error.response?.data?.error.message ||
          "Failed to create expense purpose"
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

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Expense Purpose</DialogTitle>
          <DialogDescription>
            Create a new expense purpose category for better organization.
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
                      placeholder="e.g., Office Supplies, Marketing"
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
                {isSubmitting ? "Creating..." : "Create Purpose"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
