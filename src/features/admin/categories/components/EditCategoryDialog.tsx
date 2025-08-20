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
import { Textarea } from "@/components/ui/textarea";

import { Loader2 } from "lucide-react";
import { ImageUpload } from "./ImageUpload";
import { RichTextEditor } from "./RichTextEditor";
import { ICategory } from "../types/categoryType";
import { updateCategoryById } from "../server/action/updateCategory";
import { toast } from "sonner";
import { useCategoriesMutations } from "../lib/useUpdateCategory";
import { useRouter } from "next/navigation";

// Validation schema
const categoryValidationSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase and hyphenated"),
  short_description: z.string().optional(),
  description: z.string().optional(),
  image_url: z.string().url("Invalid image URL").optional().or(z.literal("")),
});

type CategoryInput = z.infer<typeof categoryValidationSchema>;

interface EditCategoryDialogProps {
  category: ICategory | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditCategoryDialog({
  category,
  open,
  onOpenChange,
}: EditCategoryDialogProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { updateCategories } = useCategoriesMutations();

  const form = useForm<CategoryInput>({
    resolver: zodResolver(categoryValidationSchema),
    defaultValues: {
      title: "",
      slug: "",
      short_description: "",
      description: "",
      image_url: "",
    },
  });

  // Update form when category changes
  useEffect(() => {
    if (category) {
      form.reset({
        title: category.title,
        slug: category.slug,
        short_description: category.short_description || "",
        description: category.description || "",
        image_url: category.image_url || "",
      });
    }
  }, [category, form]);

  const watchTitle = form.watch("title");

  // Auto-generate slug from title only if slug field is empty
  useEffect(() => {
    if (watchTitle && !form.getValues("slug")) {
      const slug = watchTitle
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim();
      form.setValue("slug", slug);
    }
  }, [watchTitle, form]);

  const handleSubmit = async (data: CategoryInput) => {
    if (!category) return;

    setIsSubmitting(true);
    try {
      const res =
        data &&
        (await updateCategories(category._id as string, {
          ...data,
        }));
      if (!res.success) {
        toast.error(
          res.error || "Failed to update category. Please try again."
        );
        return;
      }
      if (res.success) {
        toast.success("Category updated successfully");
        router.refresh();
      }
    } catch (error) {
      console.error("Error updating category:", error);
    } finally {
      form.reset();
      onOpenChange(false);
      setIsSubmitting(false);
    }
  };

  const handleImageUpload = (url: string) => {
    form.setValue("image_url", url);
  };

  if (!category) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="min-w-1/2 max-h-[90vh] overflow-y-auto hide-scrollbar">
        <DialogHeader>
          <DialogTitle>Edit Category</DialogTitle>
          <DialogDescription>
            Update the category information. Changes will be saved immediately.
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
                    <FormLabel>Title *</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter category title" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="slug"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Slug *</FormLabel>
                    <FormControl>
                      <Input placeholder="category-slug" {...field} />
                    </FormControl>
                    {/* <FormDescription>
                      URL-friendly version of the title
                    </FormDescription> */}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="image_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category Image</FormLabel>
                  <FormControl>
                    <ImageUpload
                      value={field.value || ""}
                      onChange={handleImageUpload}
                      onRemove={() => form.setValue("image_url", "")}
                    />
                  </FormControl>
                  <FormDescription>
                    Upload an image for the category
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="short_description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Short Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Brief description of the category"
                      className="resize-none"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    A brief summary that appears in category listings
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
                      placeholder="Enter detailed description..."
                    />
                  </FormControl>
                  <FormDescription>
                    Detailed description with rich text formatting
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
                {isSubmitting ? "Updating..." : "Update Category"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
