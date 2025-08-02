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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";

// Validation schema for attribute items
const attributeItemValidationSchema = z.object({
  attribute_id: z
    .union([z.number().min(1, "Please select an attribute"), z.nan()])
    .refine((val) => !Number.isNaN(val), {
      message: "Please select an attribute",
    }),
  items_input: z.string().min(1, "At least one item is required"),
});

type AttributeItemInput = z.infer<typeof attributeItemValidationSchema>;

interface Attribute {
  _id: number;
  attribute_name: string;
  created_at: string;
  updated_at: string;
}

interface AddAttributeItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: { attribute_id: number; items: string[] }) => void;
  attributes: Attribute[];
}

export function AddAttributeItemDialog({
  open,
  onOpenChange,
  onSubmit,
  attributes,
}: AddAttributeItemDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<AttributeItemInput>({
    resolver: zodResolver(attributeItemValidationSchema),
    defaultValues: {
      attribute_id: undefined,
      items_input: "",
    },
  });

  const handleSubmit = async (data: AttributeItemInput) => {
    setIsSubmitting(true);
    try {
      // Parse comma-separated items
      const items = data.items_input
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item.length > 0);

      if (items.length === 0) {
        form.setError("items_input", {
          message: "Please enter at least one item",
        });
        setIsSubmitting(false);
        return;
      }

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const submitData = {
        attribute_id: data.attribute_id,
        items: items,
      };

      console.log("Form data submitted:", submitData);
      onSubmit(submitData);
      form.reset();
    } catch (error) {
      console.error("Error submitting attribute items:", error);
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
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Attribute Items</DialogTitle>
          <DialogDescription>
            Add multiple items to an existing attribute using comma separation.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="attribute_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Select Attribute *</FormLabel>
                  <Select
                    onValueChange={(value) =>
                      field.onChange(Number.parseInt(value))
                    }
                    value={field.value?.toString() ?? ""}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose an attribute" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {attributes.map((attribute) => (
                        <SelectItem
                          key={attribute._id}
                          value={attribute._id.toString()}
                        >
                          {attribute.attribute_name}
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
              name="items_input"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Item Names *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Red, Blue, Green, Yellow"
                      className="resize-none"
                      rows={4}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    <strong>NB:</strong> You can add multiple items by
                    separating them with commas (,)
                  </FormDescription>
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
                {isSubmitting ? "Adding..." : "Add Items"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
