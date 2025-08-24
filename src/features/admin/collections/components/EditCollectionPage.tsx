"use client";

import { useState, useCallback, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useDropzone } from "react-dropzone";
import dynamic from "next/dynamic";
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
  Eye,
  Layers,
  Camera,
  Palette,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  deleteFromCloudinaryByUrl,
  uploadToCloudinary,
} from "@/lib/cloudinary";
import { collectionsApi } from "../lib/apis/collectionsApi";
import { Collection } from "../types/collection.types";
import {
  createCollectionFormSchema,
  createCollectionSchema,
} from "../validation/collection.validation";
import Image from "next/image";

// Dynamically import JoditEditor to avoid SSR issues
const JoditEditor = dynamic(() => import("jodit-react"), { ssr: false });

type EditCollectionForm = z.infer<typeof createCollectionFormSchema>;

interface FileWithPreview extends File {
  preview: string;
}

interface EditCollectionPageProps {
  collection: Collection;
}

export default function EditCollectionPage({
  collection,
}: EditCollectionPageProps) {
  const router = useRouter();
  const [image, setImage] = useState<FileWithPreview | null>(null);
  const [coverPhoto, setCoverPhoto] = useState<FileWithPreview | null>(null);
  const [description, setDescription] = useState(collection.description || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [existingImage, setExistingImage] = useState(collection.image || "");
  const [existingCoverPhoto, setExistingCoverPhoto] = useState(
    collection.cover_photo || ""
  );

  const form = useForm<EditCollectionForm>({
    resolver: zodResolver(createCollectionFormSchema),
    defaultValues: {
      title: collection.title,
      translation: collection.translation || "",
      priority:
        typeof collection.priority === "number" ? collection.priority : 1,
      description: collection.description || "",
      status: collection.status === "active" ? "active" : "inactive",
    },
  });

  // Main image dropzone
  const onImageDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      const fileWithPreview = Object.assign(file, {
        preview: URL.createObjectURL(file),
      });
      setImage(fileWithPreview);
      setExistingImage("");
    }
  }, []);

  const {
    getRootProps: getImageRootProps,
    getInputProps: getImageInputProps,
    isDragActive: isImageDragActive,
  } = useDropzone({
    onDrop: onImageDrop,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".gif", ".webp"],
    },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024, // 5MB
  });

  // Cover photo dropzone
  const onCoverPhotoDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      const fileWithPreview = Object.assign(file, {
        preview: URL.createObjectURL(file),
      });
      setCoverPhoto(fileWithPreview);
      setExistingCoverPhoto("");
    }
  }, []);

  const {
    getRootProps: getCoverPhotoRootProps,
    getInputProps: getCoverPhotoInputProps,
    isDragActive: isCoverPhotoDragActive,
  } = useDropzone({
    onDrop: onCoverPhotoDrop,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".gif", ".webp"],
    },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024, // 5MB
  });

  // Remove images
  const removeImage = () => {
    if (image) {
      URL.revokeObjectURL(image.preview);
      setImage(null);
    } else if (existingImage) {
      setExistingImage("");
    }
  };

  const removeCoverPhoto = () => {
    if (coverPhoto) {
      URL.revokeObjectURL(coverPhoto.preview);
      setCoverPhoto(null);
    } else if (existingCoverPhoto) {
      setExistingCoverPhoto("");
    }
  };

  // Handle form submission with Cloudinary upload
  const onSubmit = async (data: EditCollectionForm) => {
    setIsSubmitting(true);
    let imageUrl: string | undefined = existingImage;
    let coverPhotoUrl: string | undefined = existingCoverPhoto;
    let imagesToDelete: string[] = [];

    try {
      // Validate form data
      const validatedData = createCollectionSchema.safeParse({
        ...data,
        description,
        priority: Number(data.priority),
      });

      if (!validatedData.success) {
        validatedData.error.issues.forEach((error) => {
          toast.error(error.message);
        });
        return;
      }

      // Upload new main image to Cloudinary if exists
      if (image) {
        try {
          imageUrl = await uploadToCloudinary(image);
          if (existingImage) {
            imagesToDelete.push(existingImage);
          }
        } catch (error) {
          console.error("Main image upload failed:", error);
          toast.error("Failed to upload main image. Please try again.");
          return;
        }
      }

      // Upload new cover photo to Cloudinary if exists
      if (coverPhoto) {
        try {
          coverPhotoUrl = await uploadToCloudinary(coverPhoto);
          if (existingCoverPhoto) {
            imagesToDelete.push(existingCoverPhoto);
          }
        } catch (error) {
          console.error("Cover photo upload failed:", error);
          toast.error("Failed to upload cover photo. Please try again.");

          // Cleanup main image if it was uploaded
          if (imageUrl && imageUrl !== existingImage) {
            try {
              await deleteFromCloudinaryByUrl(imageUrl);
            } catch (cleanupError) {
              console.error("Failed to cleanup main image:", cleanupError);
            }
          }
          return;
        }
      }

      // Prepare collection data matching the schema
      const collectionData = {
        title: data.title,
        translation: data.translation,
        priority: Number(data.priority),
        description: description,
        status: data.status as "active" | "inactive",
        image: imageUrl,
        cover_photo: coverPhotoUrl,
      };

      // Update collection
      try {
        await collectionsApi.update(collection._id.toString(), collectionData);
        toast.success("Collection updated successfully!");

        // Delete old images from Cloudinary after successful update
        for (const imageUrl of imagesToDelete) {
          try {
            await deleteFromCloudinaryByUrl(imageUrl);
          } catch (cleanupError) {
            console.error("Failed to cleanup old image:", cleanupError);
          }
        }

        router.push("/admin/promotion-management/collection/collection-list");
      } catch (error: any) {
        console.error("Error updating collection:", error);
        toast.error(
          error.response?.data?.error.message ||
            "Error updating collection. Please try again."
        );

        // Cleanup new uploaded images if update fails
        if (imageUrl && imageUrl !== existingImage) {
          try {
            await deleteFromCloudinaryByUrl(imageUrl);
          } catch (cleanupError) {
            console.error("Failed to cleanup main image:", cleanupError);
          }
        }
        if (coverPhotoUrl && coverPhotoUrl !== existingCoverPhoto) {
          try {
            await deleteFromCloudinaryByUrl(coverPhotoUrl);
          } catch (cleanupError) {
            console.error("Failed to cleanup cover photo:", cleanupError);
          }
        }
      }
    } catch (error: any) {
      console.error("Unexpected error:", error);
      toast.error(
        error.message || "An unexpected error occurred. Please try again."
      );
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

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin/promotion-management/collection/collection-list">
          <Button
            variant="outline"
            size="icon"
            className="border-emerald-200 hover:bg-emerald-50 bg-transparent"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
            Edit Collection: {collection.title}
          </h1>
          <p className="text-muted-foreground">
            Update your collection details
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Collection Information */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="border-2 border-emerald-100 dark:border-emerald-900 bg-emerald-50">
                <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950 dark:to-teal-950 rounded-t-lg">
                  <CardTitle className="flex items-center gap-2">
                    <Layers className="h-5 w-5 text-emerald-600" />
                    Collection Information
                  </CardTitle>
                  <CardDescription>
                    Update basic details about your collection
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
                              className="border-emerald-200 focus:border-emerald-400 bg-white"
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
                              className="border-emerald-200 focus:border-emerald-400 bg-white"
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
                            <Layers className="h-4 w-4 text-emerald-500" />
                            Priority *
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter priority"
                              type="number"
                              className="border-emerald-200 focus:border-emerald-400 bg-white"
                              {...field}
                              onChange={(e) =>
                                field.onChange(Number(e.target.value))
                              }
                            />
                          </FormControl>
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
                              <SelectTrigger className="border-emerald-200 focus:border-emerald-400 bg-white">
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
                              <SelectItem value="inactive">
                                <div className="flex items-center gap-2">
                                  <Layers className="h-4 w-4" />
                                  Inactive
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
                        onBlur={(newContent) => {
                          setDescription(newContent);
                          form.setValue("description", newContent);
                        }}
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
              {/* Main Image */}
              <Card className="border-2 border-dashed border-emerald-200 dark:border-emerald-800 bg-gradient-to-br from-emerald-50/50 to-teal-50/50 dark:from-emerald-950/50 dark:to-teal-950/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Camera className="h-5 w-5 text-emerald-600" />
                    Main Image
                  </CardTitle>
                  <CardDescription>
                    Update the main collection image (Max 5MB)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {image || existingImage ? (
                    <div className="relative">
                      <Image
                        src={image?.preview || existingImage}
                        width={500}
                        height={300}
                        alt="Collection preview"
                        className="w-full h-48 object-cover rounded-lg border-2 border-emerald-200"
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
                      {...getImageRootProps()}
                      className={cn(
                        "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
                        isImageDragActive
                          ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-950"
                          : "border-emerald-200 hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/50 bg-white"
                      )}
                    >
                      <input {...getImageInputProps()} />
                      <ImageIcon className="mx-auto h-12 w-12 text-emerald-400 mb-4" />
                      <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                        {isImageDragActive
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

              {/* Cover Photo */}
              <Card className="border-2 border-dashed border-teal-200 dark:border-teal-800 bg-gradient-to-br from-teal-50/50 to-emerald-50/50 dark:from-teal-950/50 dark:to-emerald-950/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Upload className="h-5 w-5 text-teal-600" />
                    Cover Photo
                  </CardTitle>
                  <CardDescription>
                    Update a cover photo for the collection (Max 5MB)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {coverPhoto || existingCoverPhoto ? (
                    <div className="relative">
                      <Image
                        src={coverPhoto?.preview || existingCoverPhoto}
                        width={500}
                        height={200}
                        alt="Cover preview"
                        className="w-full h-32 object-cover rounded-lg border-2 border-teal-200"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 h-8 w-8"
                        onClick={removeCoverPhoto}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div
                      {...getCoverPhotoRootProps()}
                      className={cn(
                        "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors",
                        isCoverPhotoDragActive
                          ? "border-teal-400 bg-teal-50 dark:bg-teal-950"
                          : "border-teal-200 hover:border-teal-300 hover:bg-teal-50/50 dark:hover:bg-teal-950/50 bg-white"
                      )}
                    >
                      <input {...getCoverPhotoInputProps()} />
                      <Upload className="mx-auto h-10 w-10 text-teal-400 mb-3" />
                      <p className="text-sm font-medium text-teal-600 dark:text-teal-400">
                        {isCoverPhotoDragActive
                          ? "Drop the cover photo here..."
                          : "Drag & drop a cover photo here, or click to select"}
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
            <Link href="/admin/promotion-management/collection/collection-list">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto border-emerald-200 hover:bg-emerald-50 bg-transparent"
              >
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              className="w-full sm:w-auto bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-lg hover:shadow-xl transition-all duration-300"
              disabled={isSubmitting || description.length < 10}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating Collection...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Update Collection
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
