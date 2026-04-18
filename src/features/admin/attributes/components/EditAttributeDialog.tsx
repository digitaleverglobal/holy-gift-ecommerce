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
import { updateAttribute } from "../lib/api/attributeService";
import { Attribute, UpdateAttributeData } from "../types/attribute.types";
import { AttributeValidation } from "../validation/attribute.validation";

type AttributeInput = z.infer<typeof AttributeValidation.updateAttributeSchema>;

interface EditAttributeDialogProps {
  attribute: Attribute | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
}

export function EditAttributeDialog({
  attribute,
  open,
  onOpenChange,
  onSubmit,
}: EditAttributeDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<AttributeInput>({
    resolver: zodResolver(AttributeValidation.updateAttributeSchema),
    defaultValues: {
      attribute_name: attribute ? attribute.attribute_name : "",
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
      const submitData: UpdateAttributeData = {
        attribute_name: data.attribute_name,
      };

      await updateAttribute(attribute._id, submitData);
      onSubmit();
      toast.success("Attribute updated successfully");
    } catch (error: any) {
      console.error("Error updating attribute:", error);
      toast.error(
        error.response?.data?.error.message || "Failed to update attribute"
      );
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
                {isSubmitting ? "Updating..." : "Update Attribute"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
