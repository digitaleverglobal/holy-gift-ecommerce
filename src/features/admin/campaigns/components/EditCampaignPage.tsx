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
  ImageIcon,
  X,
  FileText,
  Eye,
  Sparkles,
  Camera,
  Palette,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { campaignsApi } from "../lib/api/campaign";
import {
  deleteFromCloudinaryByUrl,
  uploadToCloudinary,
} from "@/lib/cloudinary";
import {
  createCampaignFormSchema,
  createCampaignSchema,
} from "../validation/campaign.validation";
import { Campaign } from "../types/campaign.types";

// Dynamically import JoditEditor to avoid SSR issues
const JoditEditor = dynamic(() => import("jodit-react"), { ssr: false });

type EditCampaignForm = z.infer<typeof createCampaignFormSchema>;

interface FileWithPreview extends File {
  preview: string;
}

interface EditCampaignPageProps {
  campaign: Campaign;
}

export default function EditCampaignPage({ campaign }: EditCampaignPageProps) {
  const router = useRouter();
  const [campaignImage, setCampaignImage] = useState<FileWithPreview | null>(
    null
  );
  const [coverImage, setCoverImage] = useState<FileWithPreview | null>(null);
  const [description, setDescription] = useState(campaign.description || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [existingCampaignImage, setExistingCampaignImage] = useState(
    campaign.photo || ""
  );
  const [existingCoverImage, setExistingCoverImage] = useState(
    campaign.cover_photo || ""
  );

  const form = useForm<EditCampaignForm>({
    resolver: zodResolver(createCampaignFormSchema),
    defaultValues: {
      title: campaign.title,
      description: campaign.description || "",
      status: campaign.status,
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
      setExistingCampaignImage(""); // Clear existing image when new one is uploaded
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
      setExistingCoverImage(""); // Clear existing cover image when new one is uploaded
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
    } else if (existingCampaignImage) {
      setExistingCampaignImage("");
    }
  };

  const removeCoverImage = () => {
    if (coverImage) {
      URL.revokeObjectURL(coverImage.preview);
      setCoverImage(null);
    } else if (existingCoverImage) {
      setExistingCoverImage("");
    }
  };

  // Handle form submission with Cloudinary upload
  const onSubmit = async (data: EditCampaignForm) => {
    setIsSubmitting(true);
    let campaignImageUrl: string | undefined = existingCampaignImage;
    let coverImageUrl: string | undefined = existingCoverImage;
    let imagesToDelete: string[] = [];

    try {
      // Validate form data
      const validatedData = createCampaignSchema.safeParse({
        ...data,
        description,
      });

      if (!validatedData.success) {
        validatedData.error.issues.forEach((error) => {
          toast.error(error.message);
        });
        return;
      }

      // Upload new campaign image to Cloudinary if exists
      if (campaignImage) {
        try {
          campaignImageUrl = await uploadToCloudinary(campaignImage);
          if (existingCampaignImage) {
            imagesToDelete.push(existingCampaignImage); // Queue old image for deletion
          }
        } catch (error) {
          console.error("Campaign image upload failed:", error);
          toast.error("Failed to upload campaign image. Please try again.");
          return;
        }
      }

      // Upload new cover image to Cloudinary if exists
      if (coverImage) {
        try {
          coverImageUrl = await uploadToCloudinary(coverImage);
          if (existingCoverImage) {
            imagesToDelete.push(existingCoverImage); // Queue old cover image for deletion
          }
        } catch (error) {
          console.error("Cover image upload failed:", error);
          toast.error("Failed to upload cover image. Please try again.");

          // Cleanup campaign image if it was uploaded
          if (campaignImageUrl && campaignImageUrl !== existingCampaignImage) {
            try {
              await deleteFromCloudinaryByUrl(campaignImageUrl);
            } catch (cleanupError) {
              console.error("Failed to cleanup campaign image:", cleanupError);
            }
          }
          return;
        }
      }

      // Prepare campaign data for update
      const campaignData = {
        title: data.title,
        description: description,
        status: data.status,
        photo: campaignImageUrl,
        cover_photo: coverImageUrl,
      };

      // Update campaign
      try {
        await campaignsApi.update(campaign._id, campaignData);
        toast.success("Campaign updated successfully!");

        // Delete old images from Cloudinary after successful update
        for (const imageUrl of imagesToDelete) {
          try {
            await deleteFromCloudinaryByUrl(imageUrl);
          } catch (cleanupError) {
            console.error("Failed to cleanup old image:", cleanupError);
          }
        }

        router.push("/admin/promotion-management/campaign/campaign-list");
      } catch (error: any) {
        console.error("Error updating campaign:", error);
        toast.error(
          error.response?.data?.message ||
            "Error updating campaign. Please try again."
        );

        // Cleanup new uploaded images if update fails
        if (campaignImageUrl && campaignImageUrl !== existingCampaignImage) {
          try {
            await deleteFromCloudinaryByUrl(campaignImageUrl);
          } catch (cleanupError) {
            console.error("Failed to cleanup campaign image:", cleanupError);
          }
        }
        if (coverImageUrl && coverImageUrl !== existingCoverImage) {
          try {
            await deleteFromCloudinaryByUrl(coverImageUrl);
          } catch (cleanupError) {
            console.error("Failed to cleanup cover image:", cleanupError);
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
    height: 275,
    placeholder: "Write your campaign description here...",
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
        <Link href="/admin/promotion-management/campaign/campaign-list">
          <Button
            variant="outline"
            size="icon"
            className="border-purple-200 hover:bg-purple-50 bg-transparent"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            Edit Campaign: {campaign.title}
          </h1>
          <p className="text-muted-foreground">
            Update your marketing campaign details
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Campaign Information */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="border-2 border-purple-100 dark:border-purple-900 bg-purple-50">
                <CardHeader className="rounded-t-lg">
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-purple-600" />
                    Campaign Information
                  </CardTitle>
                  <CardDescription>
                    Update basic details about your campaign
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-purple-500" />
                          Campaign Title *
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter campaign title"
                            className="border-purple-200 bg-white focus:border-purple-400"
                            {...field}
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
                            <SelectTrigger className="border-purple-200 focus:border-purple-400 bg-white">
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Rich Text Editor */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Palette className="h-4 w-4 text-pink-500" />
                      Description *
                    </Label>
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
              {/* Campaign Image */}
              <Card className="border-2 border-dashed border-purple-200 bg-purple-50 dark:border-purple-800 bg-gradient-to-br from-purple-50/50 to-pink-50/50 dark:from-purple-950/50 dark:to-pink-950/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Camera className="h-5 w-5 text-purple-600" />
                    Campaign Image
                  </CardTitle>
                  <CardDescription>
                    Update the main campaign image (Max 5MB)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {campaignImage || existingCampaignImage ? (
                    <div className="relative">
                      <img
                        src={
                          campaignImage?.preview ||
                          existingCampaignImage ||
                          "/placeholder.svg"
                        }
                        alt="Campaign preview"
                        className="w-full h-48 object-cover rounded-lg border-2 border-purple-200"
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
                          ? "border-purple-400 bg-purple-50 dark:bg-purple-950"
                          : "border-purple-200 hover:border-purple-300 hover:bg-purple-50/50 dark:hover:bg-purple-950/50 bg-white"
                      )}
                    >
                      <input {...getCampaignInputProps()} />
                      <ImageIcon className="mx-auto h-12 w-12 text-purple-400 mb-4" />
                      <p className="text-sm font-medium text-purple-600 dark:text-purple-400">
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
              <Card className="border-2 border-dashed bg-purple-50 border-pink-200 dark:border-pink-800 bg-gradient-to-br from-pink-50/50 to-purple-50/50 dark:from-pink-950/50 dark:to-purple-950/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Upload className="h-5 w-5 text-pink-600" />
                    Cover Image
                  </CardTitle>
                  <CardDescription>
                    Update a cover image for the campaign (Max 5MB)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {coverImage || existingCoverImage ? (
                    <div className="relative">
                      <img
                        src={
                          coverImage?.preview ||
                          existingCoverImage ||
                          "/placeholder.svg"
                        }
                        alt="Cover preview"
                        className="w-full h-32 object-cover rounded-lg border-2 border-pink-200"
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
                          ? "border-pink-400 bg-pink-50 dark:bg-pink-950"
                          : "border-pink-200 hover:border-pink-300 hover:bg-pink-50/50 dark:hover:bg-pink-950/50 bg-white"
                      )}
                    >
                      <input {...getCoverInputProps()} />
                      <Upload className="mx-auto h-10 w-10 text-pink-400 mb-3" />
                      <p className="text-sm font-medium text-pink-600 dark:text-pink-400">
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
          <div className="flex flex-col sm:flex-row justify-end gap-4 pt-6 border-t border-purple-100">
            <Link href="/admin/promotion-management/campaign/campaign-list">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto border-purple-200 hover:bg-purple-50 bg-transparent"
              >
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              className="w-full sm:w-auto bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 shadow-lg hover:shadow-xl transition-all duration-300"
              disabled={isSubmitting || description.length < 10}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating Campaign...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Update Campaign
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
