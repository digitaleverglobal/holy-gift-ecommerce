"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Save, FileText, Video, CheckCircle, Upload, X } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { RichTextEditor } from "@/features/admin/categories/components/RichTextEditor";
import { STATIC_PAGE_TEMPLATES } from "../types/static-page.types";
import { isValidVideoUrl } from "@/lib/video-utils";

// Form validation schema
const createStaticPageSchema = z.object({
  page_title: z
    .string()
    .min(2, "Page title must be at least 2 characters")
    .max(200, "Page title cannot exceed 200 characters"),
  slug: z
    .string()
    .min(2, "Slug must be at least 2 characters")
    .max(100, "Slug cannot exceed 100 characters")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug must contain only lowercase letters, numbers, and hyphens"
    )
    .optional(),
  content: z.string().min(10, "Content must be at least 10 characters"),
  cover_image: z.string().optional().or(z.literal("")),
  video_url: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (url) => !url || url === "" || isValidVideoUrl(url),
      "Please enter a valid video URL from YouTube, Vimeo, or Dailymotion"
    ),
  is_active: z.boolean(),
});

type CreateStaticPageForm = z.infer<typeof createStaticPageSchema>;

export default function CreateStaticPageForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const router = useRouter();

  const form = useForm<CreateStaticPageForm>({
    resolver: zodResolver(createStaticPageSchema),
    defaultValues: {
      page_title: "",
      slug: "",
      content: "",
      cover_image: "",
      video_url: "",
      is_active: true,
    },
  });

  // Generate slug from title
  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "");
  };

  // Watch page title to auto-generate slug
  const watchedTitle = form.watch("page_title");
  const currentSlug = form.watch("slug");

  React.useEffect(() => {
    if (watchedTitle && !currentSlug) {
      const newSlug = generateSlug(watchedTitle);
      form.setValue("slug", newSlug);
    }
  }, [watchedTitle, currentSlug, form]);

  // Load template
  const loadTemplate = (templateKey: string) => {
    const template =
      STATIC_PAGE_TEMPLATES[templateKey as keyof typeof STATIC_PAGE_TEMPLATES];
    if (template) {
      form.setValue("page_title", template.page_title);
      form.setValue("slug", template.slug);
      form.setValue("content", template.content);
      toast.success("Template loaded successfully!");
    }
  };

  // Handle image upload
  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("Only image files are allowed");
        return;
      }
      setCoverImageFile(file);
      event.target.value = "";
    }
  };

  const removeCoverImage = () => {
    setCoverImageFile(null);
    if (coverImageFile) {
      URL.revokeObjectURL(URL.createObjectURL(coverImageFile));
    }
  };

  // Clean up object URLs
  React.useEffect(() => {
    return () => {
      if (coverImageFile) {
        URL.revokeObjectURL(URL.createObjectURL(coverImageFile));
      }
    };
  }, [coverImageFile]);

  const onSubmit = async (data: CreateStaticPageForm) => {
    setIsSubmitting(true);
    try {
      // Create FormData for file upload
      const formData = new FormData();

      // Add form fields
      formData.append("page_title", data.page_title);
      formData.append("slug", data.slug || "");
      formData.append("content", data.content);
      formData.append("is_active", String(data.is_active));

      // Add cover image file if selected
      if (coverImageFile) {
        formData.append("cover_image_file", coverImageFile);
      }

      // Add video URL if provided
      if (data.video_url) {
        formData.append("video_url", data.video_url);
      }

      // Send FormData to API
      const response = await fetch("/api/admin/static-pages", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error?.message || "Failed to create static page"
        );
      }

      const result = await response.json();
      if (result.success) {
        toast.success("Static page created successfully!");
        router.push("/admin/content-management/static-pages");
      } else {
        throw new Error(result.message || "Failed to create static page");
      }
    } catch (error: any) {
      toast.error(
        error.message || "An error occurred while creating the static page"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className=" mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Create New Static Page
          </h1>
          <p className="text-muted-foreground">
            Create a new static page for your website
          </p>
        </div>
      </div>

      {/* Form */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Page Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 items-start sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="page_title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Page Title *
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <FileText className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            placeholder="Enter page title"
                            className="pl-10 border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-md"
                            {...field}
                          />
                        </div>
                      </FormControl>
                      <FormMessage className="text-xs text-red-600" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="slug"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Slug
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="auto-generated-from-title"
                          className="border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-md"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-xs text-red-600" />
                      <p className="text-xs text-gray-500">
                        Leave empty to auto-generate from title
                      </p>
                    </FormItem>
                  )}
                />
              </div>

              {/* Media Fields */}
              <div className="grid grid-cols-1 items-start sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    Cover Image
                  </label>
                  <div className="flex gap-2">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="max-w-sm"
                      id="cover-image-input"
                    />
                    <Button
                      type="button"
                      onClick={() =>
                        document.getElementById("cover-image-input")?.click()
                      }
                      size="sm"
                      variant="outline"
                    >
                      <Upload className="h-4 w-4" />
                    </Button>
                  </div>
                  {coverImageFile && (
                    <div className="relative w-32 h-32">
                      <img
                        src={URL.createObjectURL(coverImageFile)}
                        alt="Cover preview"
                        className="w-full h-full object-cover rounded-md border"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-1 right-1 h-6 w-6 rounded-full"
                        onClick={removeCoverImage}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                  <p className="text-xs text-gray-500">
                    Upload an image file for the cover image
                  </p>
                </div>

                <FormField
                  control={form.control}
                  name="video_url"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Video URL
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Video className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            placeholder="https://youtube.com/watch?v=..."
                            className="pl-10 border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-md"
                            {...field}
                          />
                        </div>
                      </FormControl>
                      <FormMessage className="text-xs text-red-600" />
                    </FormItem>
                  )}
                />
              </div>

              {/* Status */}
              <FormField
                control={form.control}
                name="is_active"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">
                      Status *
                    </FormLabel>
                    <Select
                      onValueChange={(value) =>
                        field.onChange(value === "true")
                      }
                      defaultValue={field.value ? "true" : "false"}
                    >
                      <FormControl>
                        <SelectTrigger className="border-gray-200 w-full sm:w-[180px] focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-md">
                          <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-gray-400" />
                            <SelectValue placeholder="Select status" />
                          </div>
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="true">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            Active
                          </div>
                        </SelectItem>
                        <SelectItem value="false">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                            Inactive
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-xs text-red-600" />
                  </FormItem>
                )}
              />

              {/* Content Editor */}
              <FormField
                control={form.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">
                      Page Content *
                    </FormLabel>
                    <FormControl>
                      <RichTextEditor
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="Write your page content here..."
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-red-600" />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Submit Button */}
          <div className="flex justify-end gap-4">
            <Link href="/admin/content-management/static-pages">
              <Button variant="outline" type="button">
                Cancel
              </Button>
            </Link>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Creating...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Create Page
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
