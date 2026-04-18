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
import {
  ArrowLeft,
  Save,
  FileText,
  Image,
  Video,
  CheckCircle,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { RichTextEditor } from "@/features/admin/categories/components/RichTextEditor";
import { staticPageService } from "../lib/staticPageService";
import { IStaticPage } from "../types/static-page.types";
import { getFullUrl } from "@/lib/uploadToCloud";
import { isValidVideoUrl, getVideoPlatform } from "@/lib/video-utils";

// Form validation schema
const editStaticPageSchema = z.object({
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
    ),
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

type EditStaticPageForm = z.infer<typeof editStaticPageSchema>;

interface EditStaticPageFormProps {
  pageData: IStaticPage;
}

export default function EditStaticPageForm({
  pageData,
}: EditStaticPageFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [existingCoverImage, setExistingCoverImage] = useState<string>(
    pageData.cover_image || ""
  );
  const router = useRouter();

  const form = useForm<EditStaticPageForm>({
    resolver: zodResolver(editStaticPageSchema),
    defaultValues: {
      page_title: pageData.page_title || "",
      slug: pageData.slug || "",
      content: pageData.content || "",
      cover_image: pageData.cover_image || "",
      video_url: pageData.video_url || "",
      is_active: pageData.is_active ?? true,
    },
  });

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

  const removeExistingCoverImage = () => {
    setExistingCoverImage("");
    toast.success("Cover image will be removed on save");
  };

  // Clean up object URLs
  React.useEffect(() => {
    return () => {
      if (coverImageFile) {
        URL.revokeObjectURL(URL.createObjectURL(coverImageFile));
      }
    };
  }, [coverImageFile]);

  const onSubmit = async (data: EditStaticPageForm) => {
    setIsSubmitting(true);
    try {
      // Create FormData for file upload
      const formData = new FormData();

      // Add existing cover image path
      formData.append("existingCoverImage", existingCoverImage || "");

      // Add new cover image file if selected
      if (coverImageFile) {
        formData.append("cover_image_file", coverImageFile);
      }

      // Add form fields
      formData.append("page_title", data.page_title);
      formData.append("slug", data.slug);
      formData.append("content", data.content);
      formData.append("is_active", String(data.is_active));

      // Add video URL if provided
      if (data.video_url) {
        formData.append("video_url", data.video_url);
      }

      // Send FormData to API
      const response = await fetch(`/api/admin/static-pages/${pageData._id}`, {
        method: "PUT",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error?.message || "Failed to update static page"
        );
      }

      const result = await response.json();
      if (result.success) {
        toast.success("Static page updated successfully!");
        router.push("/admin/content-management/static-pages");
      } else {
        throw new Error(result.message || "Failed to update static page");
      }
    } catch (error: any) {
      toast.error(
        error.message || "An error occurred while updating the static page"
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
            Edit Static Page
          </h1>
          <p className="text-muted-foreground">
            Update the content and settings for &quot;{pageData.page_title}
            &quot;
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
              <div className="grid items-start grid-cols-1 sm:grid-cols-2 gap-4">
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
                        Slug *
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="page-slug"
                          className="border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-md"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-xs text-red-600" />
                      <p className="text-xs text-gray-500">
                        URL: /{field.value}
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
                  {(existingCoverImage || coverImageFile) && (
                    <div className="flex flex-wrap gap-4">
                      {existingCoverImage && !coverImageFile && (
                        <div className="relative w-32 h-32">
                          <img
                            src={getFullUrl(existingCoverImage)}
                            alt="Current cover"
                            className="w-full h-full object-cover rounded-md border"
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="absolute top-1 right-1 h-6 w-6 rounded-full"
                            onClick={removeExistingCoverImage}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                      {coverImageFile && (
                        <div className="relative w-32 h-32">
                          <img
                            src={URL.createObjectURL(coverImageFile)}
                            alt="New cover preview"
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
                    </div>
                  )}
                  <p className="text-xs text-gray-500">
                    Upload a new image file to replace the current cover image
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
                  Updating...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Update Page
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
