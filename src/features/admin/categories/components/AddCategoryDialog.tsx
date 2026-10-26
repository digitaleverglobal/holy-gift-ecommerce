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
import { ImageUpload } from "./ImageUpload";
import { RichTextEditor } from "./RichTextEditor";
import { FormattedTextInput } from "@/components/ui/formatted-text-input";
import { CategoryValidation } from "../validation/categoryValidation";
import { useCategoriesMutations } from "../lib/useUpdateCategory";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { uploadToCloudinary } from "@/lib/cloudinary";

type CategoryInput = z.infer<
  typeof CategoryValidation.categoryValidationSchema
>;

interface AddCategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // onSubmit: (data: CategoryInput) => void;
}

export function AddCategoryDialog({
  open,
  onOpenChange,
}: // onSubmit,
AddCategoryDialogProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  // Hero banner (image + styled title/subtitle) for /categories/[slug]
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const { createCategory } = useCategoriesMutations();

  const form = useForm<CategoryInput>({
    resolver: zodResolver(CategoryValidation.categoryValidationSchema),
    defaultValues: {
      title: "",
      slug: "",
      short_description: "",
      description: "",
      image_url: "",
    },
  });

  const watchTitle = form.watch("title");

  // Auto-generate slug from title
  useEffect(() => {
    if (watchTitle && !form.formState.dirtyFields.slug) {
      const slug = watchTitle
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim();
      form.setValue("slug", slug);
    }
  }, [watchTitle, form]);

  // Clean up object URLs when dialog closes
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
      // Revoke object URL for the removed file
      URL.revokeObjectURL(URL.createObjectURL(prev[index]));
      return newFiles;
    });
  };

  const handleSubmit = async (data: CategoryInput) => {
    // Validate that an image file is selected
    if (files.length === 0) {
      toast.error("Please select a category image");
      return;
    }

    setIsSubmitting(true);
    try {
      // Create FormData
      const formData = new FormData();

      // Add form fields
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          formData.append(key, value.toString());
        }
      });

      // Add image file if selected
      if (files.length > 0) {
        formData.append("image_file", files[0]);
      }

      // Add hero banner fields
      formData.append("banner_title", bannerTitle || "");
      formData.append("banner_subtitle", bannerSubtitle || "");
      if (bannerFile) {
        formData.append("banner_image_file", bannerFile);
      }

      // Send FormData to API
      const response = await fetch("/api/admin/category", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error?.message || "Failed to create category"
        );
      }

      toast.success("Category created successfully");
      form.reset();
      setFiles([]);
      setBannerFile(null);
      setBannerTitle("");
      setBannerSubtitle("");
      router.refresh();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error submitting category:", error);
      toast.error(error.message || "Failed to create category");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      form.reset();
      files.forEach((file) => URL.revokeObjectURL(URL.createObjectURL(file)));
      setFiles([]);
      setBannerFile(null);
      setBannerTitle("");
      setBannerSubtitle("");
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="min-w-2/3 max-h-[90vh] overflow-y-auto hide-scrollbar">
        <DialogHeader>
          <DialogTitle>Add New Category</DialogTitle>
          <DialogDescription>
            Create a new category to organize your content. The slug will be
            auto-generated but can be edited.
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
                Upload an image for the category (required). Only the first
                image will be used as the main category image.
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

              <div className="space-y-2">
                <FormLabel>Banner Image</FormLabel>
                <div className="flex gap-2">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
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
                {isSubmitting ? "Creating..." : "Create Category"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
