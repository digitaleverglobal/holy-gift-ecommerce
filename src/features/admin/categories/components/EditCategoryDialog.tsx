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

import { Loader2, Upload, X, ImagePlus } from "lucide-react";
import { RichTextEditor } from "./RichTextEditor";
import { FormattedTextInput } from "@/components/ui/formatted-text-input";
import { ICategory } from "../types/categoryType";
import { toast } from "sonner";
import { useCategoriesMutations } from "../lib/useUpdateCategory";
import { useRouter } from "next/navigation";
import { getFullUrl } from "@/lib/uploadToCloud";

// Validation schema — image_url is a relative Spaces path (not a full URL),
// so it must not be validated with .url(); the Update button would silently
// block on validation otherwise.
const categoryValidationSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase and hyphenated"),
  short_description: z.string().optional(),
  description: z.string().optional(),
  image_url: z.string().optional(),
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
  const [files, setFiles] = useState<File[]>([]);
  const [existingImageUrl, setExistingImageUrl] = useState<string>("");
  // Hero banner (image + styled title/subtitle) for /categories/[slug]
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [existingBannerUrl, setExistingBannerUrl] = useState<string>("");
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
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
      setExistingImageUrl(category.image_url || "");
      setFiles([]);
      setExistingBannerUrl(category.banner_image || "");
      setBannerTitle(category.banner_title || "");
      setBannerSubtitle(category.banner_subtitle || "");
      setBannerFile(null);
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

  // Clean up object URLs when dialog closes or files change
  useEffect(() => {
    return () => {
      files.forEach((file) => URL.revokeObjectURL(URL.createObjectURL(file)));
    };
  }, [files]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files;
    if (selectedFiles) {
      const newFiles = Array.from(selectedFiles).filter((file) =>
        file.type.startsWith("image/")
      );
      if (selectedFiles.length > newFiles.length) {
        toast.error("Only image files are allowed");
      }
      setFiles((prev) => [...prev, ...newFiles]);
      event.target.value = "";
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => {
      const newFiles = prev.filter((_, i) => i !== index);
      URL.revokeObjectURL(URL.createObjectURL(prev[index]));
      return newFiles;
    });
  };

  const removeExistingImage = () => {
    if (!category || !existingImageUrl) return;

    // Mark for removal - actual deletion will happen on form submit
    setExistingImageUrl("");
    form.setValue("image_url", "");
    toast.success("Image marked for removal");
  };

  const handleSubmit = async (data: CategoryInput) => {
    if (!category) return;

    setIsSubmitting(true);
    try {
      // Create FormData
      const formData = new FormData();

      // Add form fields
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null && key !== "image_url") {
          formData.append(key, value.toString());
        }
      });

      // Handle existing image
      if (existingImageUrl) {
        formData.append("keepExistingImage", "true");
      } else {
        formData.append("keepExistingImage", "false");
      }

      // Add new image file if selected
      if (files.length > 0) {
        formData.append("image_file", files[0]);
      }

      // Hero banner fields — always sent (empty clears the stored value)
      formData.append("banner_title", bannerTitle || "");
      formData.append("banner_subtitle", bannerSubtitle || "");
      if (bannerFile) {
        formData.append("banner_image_file", bannerFile);
        formData.append("keepExistingBannerImage", "true");
      } else {
        formData.append(
          "keepExistingBannerImage",
          existingBannerUrl ? "true" : "false",
        );
      }

      // Send FormData to API
      const response = await fetch(`/api/admin/category/${category._id}`, {
        method: "PUT",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error?.message || "Failed to update category"
        );
      }

      toast.success("Category updated successfully");
      form.reset();
      setFiles([]);
      setExistingImageUrl("");
      setBannerFile(null);
      setExistingBannerUrl("");
      router.refresh();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error updating category:", error);
      toast.error(error.message || "Failed to update category");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      files.forEach((file) => URL.revokeObjectURL(URL.createObjectURL(file)));
      form.reset();
      setFiles([]);
      setExistingImageUrl("");
    }
    onOpenChange(newOpen);
  };

  // Remove the current banner (deletes it from Spaces on save)
  const removeExistingBanner = () => {
    setExistingBannerUrl("");
    setBannerFile(null);
  };

  if (!category) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="min-w-2/3 max-h-[90vh] overflow-y-auto hide-scrollbar">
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

            <div className="space-y-2">
              <FormLabel>Category Image *</FormLabel>

              {/* Show existing image if available */}
              {existingImageUrl && (
                <div className="flex gap-4 flex-wrap mb-4">
                  <div className="relative w-32 h-32">
                    <img
                      src={getFullUrl(existingImageUrl)}
                      alt="Current category image"
                      className="w-full h-full object-cover rounded-md border"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute top-1 right-1 h-6 w-6 rounded-full"
                      onClick={removeExistingImage}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* File upload for new images */}
              <div className="flex gap-2">
                <Input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="max-w-sm"
                  id="file-input"
                />
                <Button
                  type="button"
                  onClick={() => document.getElementById("file-input")?.click()}
                  size="sm"
                >
                  <Upload className="h-4 w-4" />
                </Button>
              </div>

              {/* Show newly selected files */}
              {files.length > 0 && (
                <div className="flex gap-4 flex-wrap">
                  {files.map((file, index) => (
                    <div key={index} className="relative w-32 h-32">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={file.name}
                        className="w-full h-full object-cover rounded-md border"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-1 right-1 h-6 w-6 rounded-full"
                        onClick={() => removeFile(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <FormDescription>
                Upload a new image to replace the current one. Only the first
                new image will be used.
              </FormDescription>
            </div>

            {/* Hero Banner Section */}
            <div className="rounded-lg border p-4 space-y-4">
              <div className="flex items-center gap-2">
                <ImagePlus className="h-5 w-5 text-primary" />
                <h3 className="font-medium">Category Banner (Optional)</h3>
              </div>
              <p className="text-xs text-muted-foreground">
                Shown as a hero at the top of the category page. Title &
                subtitle support styling (bold, color, font size) just like
                campaign titles.
              </p>

              {/* Existing banner */}
              {existingBannerUrl && (
                <div className="space-y-2">
                  <FormLabel>Current Banner</FormLabel>
                  <div className="relative w-full max-w-md h-28">
                    <img
                      src={getFullUrl(existingBannerUrl)}
                      alt="Current category banner"
                      className="w-full h-full object-cover rounded-md border"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute top-1 right-1 h-6 w-6 rounded-full"
                      onClick={removeExistingBanner}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* New banner upload */}
              <div className="space-y-2">
                <FormLabel>Banner Image</FormLabel>
                <div className="flex gap-2">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      setBannerFile(file);
                      e.target.value = "";
                    }}
                    className="max-w-sm"
                    id="banner-file-input"
                  />
                  <Button
                    type="button"
                    onClick={() =>
                      document.getElementById("banner-file-input")?.click()
                    }
                    size="sm"
                  >
                    <Upload className="h-4 w-4" />
                  </Button>
                </div>
                {bannerFile && (
                  <div className="relative w-full max-w-md h-28">
                    <img
                      src={URL.createObjectURL(bannerFile)}
                      alt={bannerFile.name}
                      className="w-full h-full object-cover rounded-md border"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute top-1 right-1 h-6 w-6 rounded-full"
                      onClick={() => setBannerFile(null)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <FormLabel>Banner Title</FormLabel>
                <FormattedTextInput
                  value={bannerTitle}
                  onChange={setBannerTitle}
                  placeholder="Enter banner title..."
                />
              </div>

              <div className="space-y-2">
                <FormLabel>Banner Subtitle</FormLabel>
                <FormattedTextInput
                  value={bannerSubtitle}
                  onChange={setBannerSubtitle}
                  placeholder="Enter banner subtitle..."
                />
              </div>
            </div>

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
