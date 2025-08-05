"use client";

import React, { useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useDropzone } from "react-dropzone";
import dynamic from "next/dynamic";
import { menuData } from "@/data/menuData";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Form,
  FormControl,
  FormDescription,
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
  Upload,
  Image as ImageIcon,
  X,
  FileText,
  Globe,
  Star,
  Eye,
  Layers,
  Camera,
  Palette,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

// Dynamically import JoditEditor to avoid SSR issues
const JoditEditor = dynamic(() => import("jodit-react"), { ssr: false });

// Form validation schema
const createCollectionSchema = z.object({
  title: z
    .string()
    .min(3, "Title must be at least 3 characters")
    .max(100, "Title must be less than 100 characters"),
  translation: z
    .string()
    .min(3, "Translation must be at least 3 characters")
    .max(100, "Translation must be less than 100 characters"),
  priority: z.string().min(1, "Priority is required"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  status: z.enum(["active", "private", "external"], {
    error: "Please select a status",
  }),
});

type CreateCollectionForm = z.infer<typeof createCollectionSchema>;

interface FileWithPreview extends File {
  preview: string;
}

export default function CreateCollectionPage() {
  const [campaignImage, setCampaignImage] = useState<FileWithPreview | null>(
    null
  );
  const [coverImage, setCoverImage] = useState<FileWithPreview | null>(null);
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CreateCollectionForm>({
    resolver: zodResolver(createCollectionSchema),
    defaultValues: {
      title: "",
      translation: "",
      priority: "",
      description: "",
      status: "active",
    },
  });

  // Campaign image dropzone
  const onCampaignImageDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      const fileWithPreview = Object.assign(file, {
        preview: URL.createObjectURL(file),
      });
      setCampaignImage(fileWithPreview);
    }
  }, []);

  const {
    getRootProps: getCampaignRootProps,
    getInputProps: getCampaignInputProps,
    isDragActive: isCampaignDragActive,
  } = useDropzone({
    onDrop: onCampaignImageDrop,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".gif", ".webp"],
    },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024, // 5MB
  });

  // Cover image dropzone
  const onCoverImageDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      const fileWithPreview = Object.assign(file, {
        preview: URL.createObjectURL(file),
      });
      setCoverImage(fileWithPreview);
    }
  }, []);

  const {
    getRootProps: getCoverRootProps,
    getInputProps: getCoverInputProps,
    isDragActive: isCoverDragActive,
  } = useDropzone({
    onDrop: onCoverImageDrop,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".gif", ".webp"],
    },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024, // 5MB
  });

  // Remove images
  const removeCampaignImage = () => {
    if (campaignImage) {
      URL.revokeObjectURL(campaignImage.preview);
      setCampaignImage(null);
    }
  };

  const removeCoverImage = () => {
    if (coverImage) {
      URL.revokeObjectURL(coverImage.preview);
      setCoverImage(null);
    }
  };

  // Handle form submission
  const onSubmit = async (data: CreateCollectionForm) => {
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("title", data.title);
      formData.append("translation", data.translation);
      formData.append("priority", data.priority);
      formData.append("description", description);
      formData.append("status", data.status);

      if (campaignImage) {
        formData.append("campaignImage", campaignImage);
      }
      if (coverImage) {
        formData.append("coverImage", coverImage);
      }

      // API call would go here
      console.log("Creating collection:", {
        ...data,
        description,
        campaignImage,
        coverImage,
      });

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 2000));

      alert("Collection created successfully!");
    } catch (error) {
      console.error("Error creating collection:", error);
      alert("Error creating collection. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const joditConfig = {
    readonly: false,
    height: 300,
    placeholder: "Write your collection description here...",
    toolbar: true,
    spellcheck: true,
    language: "en",
    toolbarButtonSize: "small" as "small",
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

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <Link href="/collections">
          <Button
            variant="outline"
            size="icon"
            className="border-emerald-200 hover:bg-emerald-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
            Create New Collection
          </h1>
          <p className="text-muted-foreground">
            Curate and organize products into collections
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Collection Information */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="border-2 border-emerald-100 dark:border-emerald-900 shadow-lg">
                <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950 dark:to-teal-950 rounded-t-lg">
                  <CardTitle className="flex items-center gap-2">
                    <Layers className="h-5 w-5 text-emerald-600" />
                    Collection Information
                  </CardTitle>
                  <CardDescription>
                    Basic details about your collection
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Layers className="h-4 w-4 text-emerald-500" />
                            Collection Title *
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter collection title"
                              className="border-emerald-200 focus:border-emerald-400"
                              {...field}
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
                          <FormLabel className="flex items-center gap-2">
                            <Globe className="h-4 w-4 text-blue-500" />
                            Translation *
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter translation"
                              className="border-emerald-200 focus:border-emerald-400"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="priority"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Star className="h-4 w-4 text-yellow-500" />
                            Priority *
                          </FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger className="border-emerald-200 focus:border-emerald-400">
                                <SelectValue placeholder="Select priority" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="1">
                                Priority 1 (Highest)
                              </SelectItem>
                              <SelectItem value="2">
                                Priority 2 (High)
                              </SelectItem>
                              <SelectItem value="3">
                                Priority 3 (Medium)
                              </SelectItem>
                              <SelectItem value="4">
                                Priority 4 (Low)
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Eye className="h-4 w-4 text-green-500" />
                            Status *
                          </FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger className="border-emerald-200 focus:border-emerald-400">
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="active">
                                <div className="flex items-center gap-2">
                                  <Eye className="h-4 w-4" />
                                  Active
                                </div>
                              </SelectItem>
                              <SelectItem value="private">
                                <div className="flex items-center gap-2">
                                  <Layers className="h-4 w-4" />
                                  Private
                                </div>
                              </SelectItem>
                              <SelectItem value="external">
                                <div className="flex items-center gap-2">
                                  <ExternalLink className="h-4 w-4" />
                                  External
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Rich Text Editor */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Palette className="h-4 w-4 text-teal-500" />
                      Description *
                    </Label>
                    <div className="border-2 border-emerald-100 rounded-lg overflow-hidden">
                      <JoditEditor
                        value={description}
                        config={joditConfig}
                        onBlur={(newContent) => setDescription(newContent)}
                        onChange={(newContent) => {}}
                      />
                    </div>
                    {description.length < 10 && (
                      <p className="text-sm text-red-500">
                        Description must be at least 10 characters
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Image Upload Section */}
            <div className="space-y-6">
              {/* Collection Image */}
              <Card className="border-2 border-dashed border-emerald-200 dark:border-emerald-800 bg-gradient-to-br from-emerald-50/50 to-teal-50/50 dark:from-emerald-950/50 dark:to-teal-950/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Camera className="h-5 w-5 text-emerald-600" />
                    Collection Image
                  </CardTitle>
                  <CardDescription>
                    Upload the main collection image (Max 5MB)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {campaignImage ? (
                    <div className="relative">
                      <img
                        src={campaignImage.preview}
                        alt="Collection preview"
                        className="w-full h-48 object-cover rounded-lg border-2 border-emerald-200"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 h-8 w-8"
                        onClick={removeCampaignImage}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div
                      {...getCampaignRootProps()}
                      className={cn(
                        "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
                        isCampaignDragActive
                          ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-950"
                          : "border-emerald-200 hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/50"
                      )}
                    >
                      <input {...getCampaignInputProps()} />
                      <ImageIcon className="mx-auto h-12 w-12 text-emerald-400 mb-4" />
                      <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                        {isCampaignDragActive
                          ? "Drop the image here..."
                          : "Drag & drop an image here, or click to select"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-2">
                        PNG, JPG, GIF up to 5MB
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Cover Image */}
              <Card className="border-2 border-dashed border-teal-200 dark:border-teal-800 bg-gradient-to-br from-teal-50/50 to-emerald-50/50 dark:from-teal-950/50 dark:to-emerald-950/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Upload className="h-5 w-5 text-teal-600" />
                    Cover Image
                  </CardTitle>
                  <CardDescription>
                    Upload a cover image for the collection (Max 5MB)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {coverImage ? (
                    <div className="relative">
                      <img
                        src={coverImage.preview}
                        alt="Cover preview"
                        className="w-full h-32 object-cover rounded-lg border-2 border-teal-200"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 h-8 w-8"
                        onClick={removeCoverImage}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div
                      {...getCoverRootProps()}
                      className={cn(
                        "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors",
                        isCoverDragActive
                          ? "border-teal-400 bg-teal-50 dark:bg-teal-950"
                          : "border-teal-200 hover:border-teal-300 hover:bg-teal-50/50 dark:hover:bg-teal-950/50"
                      )}
                    >
                      <input {...getCoverInputProps()} />
                      <Upload className="mx-auto h-10 w-10 text-teal-400 mb-3" />
                      <p className="text-sm font-medium text-teal-600 dark:text-teal-400">
                        {isCoverDragActive
                          ? "Drop the cover image here..."
                          : "Drag & drop a cover image here, or click to select"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-2">
                        PNG, JPG, GIF up to 5MB
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row justify-end gap-4 pt-6 border-t border-emerald-100">
            <Link href="/collections">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto border-emerald-200 hover:bg-emerald-50"
              >
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              className="w-full sm:w-auto bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-lg hover:shadow-xl transition-all duration-300"
              disabled={isSubmitting || description.length < 10}
            >
              <Save className="w-4 h-4 mr-2" />
              {isSubmitting ? "Creating Collection..." : "Create Collection"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
