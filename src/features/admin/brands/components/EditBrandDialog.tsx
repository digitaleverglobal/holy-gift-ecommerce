"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import dynamic from "next/dynamic";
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
import { Loader2, ImageIcon, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { updateBrand } from "../lib/api/brandService";
import { useDropzone } from "react-dropzone";
import { cn } from "@/lib/utils";
import {
  uploadToCloudinary,
  deleteFromCloudinaryByUrl,
} from "@/lib/cloudinary";
import { Brand, UpdateBrandData } from "../types/brands.types";

// Dynamically import JoditEditor to avoid SSR issues
const JoditEditor = dynamic(() => import("jodit-react"), { ssr: false });

interface FileWithPreview extends File {
  preview: string;
}

// Validation schema for brand
const brandValidationSchema = z.object({
  title: z
    .string()
    .min(1, "Brand name is required")
    .max(100, "Brand name must be less than 100 characters"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(100, "Slug must be less than 100 characters")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must be lowercase with hyphens only (e.g., my-brand)"
    ),
  translation: z.string().optional(),
  priority: z
    .string()
    .regex(/^\d+$/, "Priority must be a number")
    .refine((val) => Number.parseInt(val) >= 1, "Priority must be at least 1")
    .refine(
      (val) => Number.parseInt(val) <= 1000,
      "Priority must be less than 1000"
    ),
  description: z
    .string()
    .max(5000, "Description cannot exceed 5000 characters")
    .optional()
    .or(z.literal("")),
  status: z.enum(["active", "inactive"], {
    error: "Please select a status",
  }),
});

type BrandInput = z.infer<typeof brandValidationSchema>;

interface EditBrandDialogProps {
  brand: Brand | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
}

export function EditBrandDialog({
  brand,
  open,
  onOpenChange,
  onSubmit,
}: EditBrandDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [brandImage, setBrandImage] = useState<FileWithPreview | null>(null);
  const [existingBrandImage, setExistingBrandImage] = useState(
    brand?.image || ""
  );
  const [description, setDescription] = useState(brand?.description || "");

  const form = useForm<BrandInput>({
    resolver: zodResolver(brandValidationSchema),
    defaultValues: {
      title: "",
      slug: "",
      translation: "",
      priority: "1",
      description: "",
      status: "active",
    },
  });

  // Update form when brand changes
  useEffect(() => {
    if (brand) {
      form.reset({
        title: brand.title,
        slug: brand.slug || "",
        translation: brand.translation || "",
        priority: brand.priority.toString(),
        description: brand.description || "",
        status: brand.status,
      });
      setDescription(brand.description || "");
      setExistingBrandImage(brand.image || "");
    }
  }, [brand, form]);

  // Image dropzone
  const onImageDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      const fileWithPreview = Object.assign(file, {
        preview: URL.createObjectURL(file),
      });
      setBrandImage(fileWithPreview);
      setExistingBrandImage(""); // Clear existing image when new one is uploaded
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: onImageDrop,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".gif", ".webp"],
    },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024, // 5MB
  });

  // Remove image
  const removeImage = () => {
    if (brandImage) {
      URL.revokeObjectURL(brandImage.preview);
      setBrandImage(null);
    } else if (existingBrandImage) {
      setExistingBrandImage("");
    }
  };

  const joditConfig = {
    readonly: false,
    height: 275,
    placeholder: "Write your brand description here...",
    toolbar: true,
    spellcheck: true,
    language: "en",
    toolbarButtonSize: "small" as const,
    theme: "default",
    buttons: [
      "bold",
      "italic",
      "underline",
      "|",
      "ul",
      "ol",
      "|",
      "font",
      "fontsize",
      "|",
      "outdent",
      "indent",
      "align",
      "|",
      "hr",
      "link",
      "table",
      "|",
      "undo",
      "redo",
      "|",
      "fullsize",
      "preview",
    ],
  };

  const handleSubmit = async (data: BrandInput) => {
    if (!brand) return;

    setIsSubmitting(true);
    let imageUrl: string | undefined = existingBrandImage;
    let imagesToDelete: string[] = [];

    try {
      // Upload new image to Cloudinary if exists
      if (brandImage) {
        try {
          imageUrl = await uploadToCloudinary(brandImage);
          if (existingBrandImage) {
            imagesToDelete.push(existingBrandImage); // Queue old image for deletion
          }
        } catch (error) {
          console.error("Image upload failed:", error);
          toast.error("Failed to upload brand image. Please try again.");
          return;
        }
      }

      const submitData: UpdateBrandData = {
        title: data.title,
        slug: data.slug,
        translation: data.translation || undefined,
        priority: Number.parseInt(data.priority),
        description: data.description || undefined,
        image: imageUrl || undefined,
        status: data.status,
      };

      await updateBrand(brand._id, submitData);
      // Delete old images from Cloudinary after successful update
      for (const imageUrl of imagesToDelete) {
        try {
          await deleteFromCloudinaryByUrl(imageUrl);
        } catch (cleanupError) {
          console.error("Failed to cleanup old image:", cleanupError);
        }
      }
      onSubmit();
    } catch (error: any) {
      console.error("Error updating brand:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to update brand"
      );

      // Cleanup new uploaded image if update fails
      if (imageUrl && imageUrl !== existingBrandImage) {
        try {
          await deleteFromCloudinaryByUrl(imageUrl);
        } catch (cleanupError) {
          console.error("Failed to cleanup image:", cleanupError);
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!brand) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="min-w-2/3 max-h-[90vh] overflow-y-auto hide-scrollbar">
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
            <div className="grid gap-4 md:grid-cols-2 items-start">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Brand Name *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter brand name"
                        {...field}
                        className="cursor-pointer border-purple-200 focus:border-purple-400"
                      />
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
                        className="cursor-pointer border-purple-200 focus:border-purple-400"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2 items-start">
              <FormField
                control={form.control}
                name="slug"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Slug *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., nike, adidas, samsung"
                        {...field}
                        onChange={(e) => {
                          const value = e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]/g, "-")
                            .replace(/-+/g, "-");
                          field.onChange(value);
                        }}
                        className="cursor-pointer border-purple-200 focus:border-purple-400"
                      />
                    </FormControl>
                    <FormDescription>
                      URL-friendly version (lowercase, hyphens only)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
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
                        className="cursor-pointer border-purple-200 focus:border-purple-400"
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
                        <SelectTrigger className="cursor-pointer w-full border-purple-200 focus:border-purple-400">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="active" className="cursor-pointer">
                          Active
                        </SelectItem>
                        <SelectItem value="inactive" className="cursor-pointer">
                          Inactive
                        </SelectItem>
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
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <div className="border-2 border-purple-100 rounded-lg overflow-hidden">
                    <JoditEditor
                      value={description}
                      config={joditConfig}
                      onBlur={(newContent) => {
                        setDescription(newContent);
                        form.setValue("description", newContent);
                      }}
                      onChange={(newContent) => {}}
                    />
                  </div>
                  {description.length > 0 && description.length < 10 && (
                    <p className="text-sm text-red-500">
                      Description must be at least 10 characters
                    </p>
                  )}
                  <FormDescription>
                    Add a detailed description of the brand
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormItem>
              <FormLabel>Brand Logo</FormLabel>
              {brandImage || existingBrandImage ? (
                <div className="relative">
                  <img
                    src={
                      brandImage?.preview ||
                      existingBrandImage ||
                      "/placeholder.svg"
                    }
                    alt="Brand preview"
                    className="w-full h-48 object-cover rounded-lg border-2 border-purple-200"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2 h-8 w-8"
                    onClick={removeImage}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div
                  {...getRootProps()}
                  className={cn(
                    "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
                    isDragActive
                      ? "border-purple-400 bg-purple-50 dark:bg-purple-950"
                      : "border-purple-200 hover:border-purple-300 hover:bg-purple-50/50 dark:hover:bg-purple-950/50 bg-white"
                  )}
                >
                  <input {...getInputProps()} />
                  <ImageIcon className="mx-auto h-12 w-12 text-purple-400 mb-4" />
                  <p className="text-sm font-medium text-purple-600 dark:text-purple-400">
                    {isDragActive
                      ? "Drop the image here..."
                      : "Drag & drop an image here, or click to select"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    PNG, JPG, GIF up to 5MB
                  </p>
                </div>
              )}
              <FormDescription>
                Upload a logo image for the brand
              </FormDescription>
            </FormItem>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
                className="cursor-pointer border-purple-200 hover:bg-purple-50"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  isSubmitting ||
                  (description.length > 0 && description.length < 10)
                }
                className="cursor-pointer bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
              >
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
