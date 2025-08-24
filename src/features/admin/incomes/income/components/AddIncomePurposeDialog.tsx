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
import { createIncomePurpose } from "../lib/api/incomeService";

// Validation schema for income purpose
const incomePurposeValidationSchema = z.object({
  purpose: z
    .string()
    .min(1, "Purpose is required")
    .max(50, "Purpose must be less than 50 characters")
    .regex(
      /^[a-zA-Z\s&-]+$/,
      "Purpose can only contain letters, spaces, & and -"
    ),
});

type IncomePurposeInput = z.infer<typeof incomePurposeValidationSchema>;

interface AddIncomePurposeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
}

export function AddIncomePurposeDialog({
  open,
  onOpenChange,
  onSubmit,
}: AddIncomePurposeDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<IncomePurposeInput>({
    resolver: zodResolver(incomePurposeValidationSchema),
    defaultValues: {
      purpose: "",
    },
  });

  const handleSubmit = async (data: IncomePurposeInput) => {
    setIsSubmitting(true);
    try {
      await createIncomePurpose(data);
      form.reset();
      onSubmit();
    } catch (error: any) {
      console.error("Error submitting income purpose:", error);
      toast.error(
        error.response?.data?.error.message || "Failed to create income purpose"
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
          <DialogTitle>Add Income Purpose</DialogTitle>
          <DialogDescription>
            Create a new income purpose category for better organization.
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
                      placeholder="e.g., Product Sales, Consulting"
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
