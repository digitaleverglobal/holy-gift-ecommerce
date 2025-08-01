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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ImageUpload } from "../../product-management/categories/components/ImageUpload";
import { RichTextEditor } from "../../product-management/categories/components/RichTextEditor";

// Validation schema for brand
const brandValidationSchema = z.object({
  title: z
    .string()
    .min(1, "Brand name is required")
    .max(100, "Brand name must be less than 100 characters"),
  translation: z.string().optional(),
  priority: z
    .number()
    .min(1, "Priority must be at least 1")
    .max(1000, "Priority must be less than 1000"),
  description: z.string().optional(),
  image: z.string().url("Invalid image URL").optional().or(z.literal("")),
  status: z.enum(["active", "inactive"], {
    error: "Please select a status",
  }),
});

type BrandInput = z.infer<typeof brandValidationSchema>;

interface Brand {
  _id: number;
  title: string;
  translation?: string;
  priority: number;
  description?: string;
  image?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface EditBrandDialogProps {
  brand: Brand | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: BrandInput & { _id: number }) => void;
}

export function EditBrandDialog({
  brand,
  open,
  onOpenChange,
  onSubmit,
}: EditBrandDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<BrandInput>({
    resolver: zodResolver(brandValidationSchema),
    defaultValues: {
      title: "",
      translation: "",
      priority: 1,
      description: "",
      image: "",
      status: "active",
    },
  });

  // Update form when brand changes
  useEffect(() => {
    if (brand) {
      form.reset({
        title: brand.title,
        translation: brand.translation || "",
        priority: brand.priority,
        description: brand.description || "",
        image: brand.image || "",
        status: brand.status as "active" | "inactive",
      });
    }
  }, [brand, form]);

  const handleSubmit = async (data: BrandInput) => {
    if (!brand) return;

    setIsSubmitting(true);
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));
      console.log("Updated brand data:", data);
      onSubmit({ ...data, _id: brand._id });
    } catch (error) {
      console.error("Error updating brand:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!brand) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="min-w-1/2 max-h-[90vh] overflow-y-auto hide-scrollbar">
        <DialogHeader>
          <DialogTitle>Edit Brand</DialogTitle>
          <DialogDescription>
            Update the brand information. Changes will be saved immediately.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-6"
          >
            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Brand Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter brand name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="translation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Translation</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter translation (Arabic, etc.)"
                        {...field}
                      />
                    </FormControl>

                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Enter priority (1-1000)"
                        {...field}
                        onChange={(e) =>
                          field.onChange(Number.parseInt(e.target.value) || 1)
                        }
                      />
                    </FormControl>
                    <FormDescription>
                      Lower numbers have higher priority
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Select the status of the brand
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="image"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Brand Logo</FormLabel>
                  <FormControl>
                    <ImageUpload
                      value={field.value || ""}
                      onChange={(url) => form.setValue("image", url)}
                      onRemove={() => form.setValue("image", "")}
                    />
                  </FormControl>
                  <FormDescription>
                    Upload a logo image for the brand
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <RichTextEditor
                      value={field.value || ""}
                      onChange={field.onChange}
                      placeholder="Enter brand description..."
                    />
                  </FormControl>
                  <FormDescription>
                    Detailed description of the brand
                  </FormDescription>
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
                {isSubmitting ? "Updating..." : "Update Brand"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
