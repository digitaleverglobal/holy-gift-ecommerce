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
import { toast } from "sonner";
import {
  Attribute,
  createAttributeItem,
  CreateAttributeItemData,
} from "../lib/api/attributeService";

// Validation schema for attribute items
const attributeItemValidationSchema = z.object({
  attribute_id: z.string().min(1, "Please select an attribute"),
  items_input: z.string().min(1, "At least one item is required"),
});

type AttributeItemInput = z.infer<typeof attributeItemValidationSchema>;

interface AddAttributeItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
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
      attribute_id: "",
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

      // Create items one by one (API expects single item per request)
      const itemsString = items.join(",");
      const submitData: CreateAttributeItemData = {
        item_name: itemsString,
        attribute_id: data.attribute_id,
      };

      await createAttributeItem(submitData);
      form.reset();
      onSubmit();
      toast.success(`${items.length} item(s) added successfully`);
    } catch (error: any) {
      console.error("Error submitting attribute items:", error);
      toast.error(error.response?.data?.message || "Failed to add items");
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
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="cursor-pointer w-full">
                        <SelectValue placeholder="Choose an attribute" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {attributes.map((attribute) => (
                        <SelectItem
                          key={attribute._id}
                          value={attribute._id}
                          className="cursor-pointer"
                        >
                          {attribute.name}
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
                      className="resize-none cursor-pointer"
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
                {isSubmitting ? "Adding..." : "Add Items"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
