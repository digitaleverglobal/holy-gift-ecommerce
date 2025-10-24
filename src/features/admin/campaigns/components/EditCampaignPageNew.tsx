"use client";

import { useCallback, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";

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
import { Switch } from "@/components/ui/switch";
import {
  Calendar,
  Upload,
  X,
  Image as ImageIcon,
  Plus,
  Search,
  GripVertical,
  Trash2,
} from "lucide-react";

import {
  editCampaignFormSchema,
  EditCampaignFormInput,
} from "../validation/campaign.validation";
import { campaignsApi } from "../lib/api/campaign";
import {
  uploadToCloudinary,
  deleteFromCloudinaryByUrl as deleteFromCloudinary,
} from "@/lib/cloudinary";
import ProductSearch from "../../purchase/components/ProductSearch";
import { Campaign, PopulatedCampaign } from "../types/campaign.types";

interface FileWithPreview extends File {
  preview: string;
  id: string;
}

interface ProductVariant {
  _id: string;
  SKU: string;
  regular_price: number;
  special_price?: number;
  stock: number;
  product_id: {
    _id: string;
    title: string;
    images?: string[];
  };
}

interface EditCampaignPageProps {
  campaign: Campaign | PopulatedCampaign;
}

export default function EditCampaignPage({ campaign }: EditCampaignPageProps) {
  const router = useRouter();
  const [coverImages, setCoverImages] = useState<FileWithPreview[]>([]);
  const [galleryImages, setGalleryImages] = useState<FileWithPreview[]>([]);
  const [existingCoverImages, setExistingCoverImages] = useState<string[]>(
    campaign.cover_images || []
  );
  const [existingGalleryImages, setExistingGalleryImages] = useState<string[]>(
    campaign.gallery_images || []
  );
  const [selectedProducts, setSelectedProducts] = useState<ProductVariant[]>(
    []
  );
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm<EditCampaignFormInput>({
    resolver: zodResolver(editCampaignFormSchema),
    defaultValues: {
      titles: campaign.titles || [""],
      gallery_image_titles: campaign.gallery_image_titles || [],
      is_show_home_page: campaign.is_show_home_page,
      ending_date: campaign.ending_date
        ? new Date(campaign.ending_date).toISOString().slice(0, 16)
        : "",
      status: campaign.status,
    },
  });

  // Load existing products on component mount
  useEffect(() => {
    const loadExistingProducts = async () => {
      try {
        if (campaign.product_variants && campaign.product_variants.length > 0) {
          // Check if product_variants are already populated objects or just IDs
          const firstVariant = campaign.product_variants[0];

          if (typeof firstVariant === "object" && "_id" in firstVariant) {
            // Product variants are already populated, use them directly
            setSelectedProducts(campaign.product_variants as ProductVariant[]);
          } else {
            // Product variants are just IDs, need to fetch the data
            const { getProductVariants } = await import(
              "../../purchase/lib/api/purchase.api"
            );

            const response = await getProductVariants(
              1,
              1000, // Get a large number to ensure we find all variants
              "created_at",
              "desc",
              undefined,
              "" // No search filter
            );

            if (response.data && response.data.variants) {
              // Filter the variants to only include those in the campaign
              const campaignProducts = response.data.variants.filter(
                (variant: ProductVariant) =>
                  (campaign.product_variants as string[]).includes(variant._id)
              );

              console.log("Found campaign products:", campaignProducts);
              setSelectedProducts(campaignProducts);
            }
          }
        }
      } catch (error) {
        console.error("Error loading existing products:", error);
        toast.error("Failed to load existing campaign products");
      }
    };

    loadExistingProducts();
  }, [campaign.product_variants]);

  // Cover images dropzone
  const onCoverImagesDrop = useCallback((acceptedFiles: File[]) => {
    const newImages = acceptedFiles.map((file) => {
      const id = Math.random().toString(36).substr(2, 9);
      return Object.assign(file, {
        preview: URL.createObjectURL(file),
        id,
      });
    });

    setCoverImages((prev) => [...prev, ...newImages]);
  }, []);

  const {
    getRootProps: getCoverImagesRootProps,
    getInputProps: getCoverImagesInputProps,
    isDragActive: isCoverImagesDragActive,
  } = useDropzone({
    onDrop: onCoverImagesDrop,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".gif", ".webp"],
    },
    maxFiles: 10,
    maxSize: 5 * 1024 * 1024, // 5MB per file
  });

  // Gallery images dropzone
  const onGalleryImagesDrop = useCallback((acceptedFiles: File[]) => {
    const newImages = acceptedFiles.map((file) => {
      const id = Math.random().toString(36).substr(2, 9);
      return Object.assign(file, {
        preview: URL.createObjectURL(file),
        id,
      });
    });

    setGalleryImages((prev) => [...prev, ...newImages]);
  }, []);

  const {
    getRootProps: getGalleryImagesRootProps,
    getInputProps: getGalleryImagesInputProps,
    isDragActive: isGalleryImagesDragActive,
  } = useDropzone({
    onDrop: onGalleryImagesDrop,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".gif", ".webp"],
    },
    maxFiles: 20,
    maxSize: 5 * 1024 * 1024, // 5MB per file
  });

  // Remove new cover image
  const removeCoverImage = (id: string) => {
    setCoverImages((prev) => {
      const image = prev.find((img) => img.id === id);
      if (image) {
        URL.revokeObjectURL(image.preview);
      }
      return prev.filter((img) => img.id !== id);
    });
  };

  // Remove new gallery image
  const removeGalleryImage = (id: string) => {
    setGalleryImages((prev) => {
      const image = prev.find((img) => img.id === id);
      if (image) {
        URL.revokeObjectURL(image.preview);
      }
      return prev.filter((img) => img.id !== id);
    });
  };

  // Remove existing cover image
  const removeExistingCoverImage = (imageUrl: string) => {
    setExistingCoverImages((prev) => prev.filter((url) => url !== imageUrl));
  };

  // Remove existing gallery image
  const removeExistingGalleryImage = (imageUrl: string) => {
    setExistingGalleryImages((prev) => prev.filter((url) => url !== imageUrl));
  };

  // Handle product selection
  const handleProductSelect = (product: ProductVariant) => {
    if (!selectedProducts.find((p) => p._id === product._id)) {
      setSelectedProducts((prev) => [...prev, product]);
    }
    setShowProductSearch(false);
  };

  const handleProductsSelect = (products: ProductVariant[]) => {
    const newProducts = products.filter(
      (product) => !selectedProducts.find((p) => p._id === product._id)
    );
    setSelectedProducts((prev) => [...prev, ...newProducts]);
    setShowProductSearch(false);
  };

  const removeProduct = (productId: string) => {
    setSelectedProducts((prev) => prev.filter((p) => p._id !== productId));
  };

  // Handle form submission
  const onSubmit = async (data: EditCampaignFormInput) => {
    const totalCoverImages = existingCoverImages.length + coverImages.length;

    if (totalCoverImages === 0) {
      toast.error("Please keep at least one cover image");
      return;
    }

    if (selectedProducts.length === 0) {
      toast.error("Please select at least one product for the campaign");
      return;
    }

    // Validate that all titles are filled
    const filledTitles = data.titles.filter((title) => title.trim() !== "");
    if (filledTitles.length === 0) {
      toast.error("Please provide at least one title");
      return;
    }

    setIsSubmitting(true);

    try {
      // Upload new cover images to Cloudinary
      const newCoverImageUrls: string[] = [];
      for (const image of coverImages) {
        const imageUrl = await uploadToCloudinary(image);
        newCoverImageUrls.push(imageUrl);
      }

      // Upload new gallery images to Cloudinary
      const newGalleryImageUrls: string[] = [];
      for (const image of galleryImages) {
        const imageUrl = await uploadToCloudinary(image);
        newGalleryImageUrls.push(imageUrl);
      }

      // Combine existing and new images
      const finalCoverImages = [...existingCoverImages, ...newCoverImageUrls];
      const finalGalleryImages = [
        ...existingGalleryImages,
        ...newGalleryImageUrls,
      ];

      // Delete removed cover images from Cloudinary
      const originalCoverImages = campaign.cover_images || [];
      const removedCoverImages = originalCoverImages.filter(
        (url: string) => !existingCoverImages.includes(url)
      );

      // Delete removed gallery images from Cloudinary
      const originalGalleryImages = campaign.gallery_images || [];
      const removedGalleryImages = originalGalleryImages.filter(
        (url: string) => !existingGalleryImages.includes(url)
      );

      // Delete removed images from Cloudinary
      for (const imageUrl of [...removedCoverImages, ...removedGalleryImages]) {
        try {
          await deleteFromCloudinary(imageUrl);
        } catch (error) {
          console.warn("Failed to delete image from Cloudinary:", imageUrl);
        }
      }

      // Filter out empty titles and gallery image titles
      const validTitles = data.titles.filter((title) => title.trim() !== "");
      const validGalleryTitles = data.gallery_image_titles.filter(
        (title) => title.trim() !== ""
      );

      // Prepare campaign data
      const campaignData = {
        titles: validTitles,
        cover_images: finalCoverImages,
        gallery_images: finalGalleryImages,
        gallery_image_titles: validGalleryTitles,
        is_show_home_page: data.is_show_home_page,
        ending_date: data.ending_date,
        product_variants: selectedProducts.map((p) => p._id),
        status: data.status,
      };

      // Update campaign
      await campaignsApi.update(campaign._id, campaignData);

      toast.success("Campaign updated successfully!");
      router.push("/admin/promotion-management/campaign/campaign-list");
    } catch (error: any) {
      console.error("Error updating campaign:", error);
      toast.error(error.message || "Failed to update campaign");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold ">Edit Campaign</h1>
          <p className="text-muted-foreground text-sm">
            Update your marketing campaign details
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Campaign Information */}
            <div className="lg:col-span-2 space-y-6">
              {/* Campaign Titles */}
              <Card className="border-2 border-purple-100 dark:border-purple-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-purple-600" />
                    Campaign Titles
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="titles"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Campaign Titles *</FormLabel>
                        <div className="space-y-2">
                          {field.value.map((title, index) => (
                            <div key={index} className="flex gap-2">
                              <FormControl>
                                <Input
                                  placeholder={`Enter campaign title ${
                                    index + 1
                                  }`}
                                  value={title}
                                  onChange={(e) => {
                                    const newTitles = [...field.value];
                                    newTitles[index] = e.target.value;
                                    field.onChange(newTitles);
                                  }}
                                  className="focus:ring-purple-500 focus:border-purple-500"
                                />
                              </FormControl>
                              {field.value.length > 1 && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const newTitles = field.value.filter(
                                      (_, i) => i !== index
                                    );
                                    field.onChange(newTitles);
                                  }}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          ))}
                          {field.value.length < 5 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                field.onChange([...field.value, ""]);
                              }}
                              className="mt-2"
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Add Title
                            </Button>
                          )}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Cover Images */}
              <Card className="border-2 border-green-100 dark:border-green-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageIcon className="h-5 w-5 text-green-600" />
                    Cover Images
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Existing Cover Images */}
                  {existingCoverImages.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-medium text-sm">
                        Current Cover Images
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {existingCoverImages.map((imageUrl, index) => (
                          <div key={imageUrl} className="relative group">
                            <img
                              src={imageUrl}
                              alt={`Current cover ${index + 1}`}
                              className="w-full h-24 object-cover rounded-lg border"
                            />
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => removeExistingCoverImage(imageUrl)}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Cover Image Upload Area */}
                  <div
                    {...getCoverImagesRootProps()}
                    className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                      isCoverImagesDragActive
                        ? "border-green-500 bg-green-50 dark:bg-green-950"
                        : "border-gray-300 hover:border-green-400"
                    }`}
                  >
                    <input {...getCoverImagesInputProps()} />
                    <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <p className="text-lg font-medium text-gray-900 dark:text-gray-100">
                      Drop cover images here or click to upload
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      PNG, JPG, GIF up to 5MB each (Max 10 images)
                    </p>
                  </div>

                  {/* New Cover Images */}
                  {coverImages.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-medium text-sm">New Cover Images</h4>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {coverImages.map((image, index) => (
                          <div key={image.id} className="relative group">
                            <img
                              src={image.preview}
                              alt={`New cover ${index + 1}`}
                              className="w-full h-24 object-cover rounded-lg border"
                            />
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => removeCoverImage(image.id)}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Gallery Images */}
              <Card className="border-2 border-blue-100 dark:border-blue-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageIcon className="h-5 w-5 text-blue-600" />
                    Gallery Images
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Existing Gallery Images */}
                  {existingGalleryImages.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-medium text-sm">
                        Current Gallery Images
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {existingGalleryImages.map((imageUrl, index) => (
                          <div key={imageUrl} className="relative group">
                            <img
                              src={imageUrl}
                              alt={`Current gallery ${index + 1}`}
                              className="w-full h-24 object-cover rounded-lg border"
                            />
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() =>
                                removeExistingGalleryImage(imageUrl)
                              }
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Gallery Image Upload Area */}
                  <div
                    {...getGalleryImagesRootProps()}
                    className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                      isGalleryImagesDragActive
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950"
                        : "border-gray-300 hover:border-blue-400"
                    }`}
                  >
                    <input {...getGalleryImagesInputProps()} />
                    <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <p className="text-lg font-medium text-gray-900 dark:text-gray-100">
                      Drop gallery images here or click to upload
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      PNG, JPG, GIF up to 5MB each (Max 20 images)
                    </p>
                  </div>

                  {/* New Gallery Images */}
                  {galleryImages.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-medium text-sm">
                        New Gallery Images
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {galleryImages.map((image, index) => (
                          <div key={image.id} className="relative group">
                            <img
                              src={image.preview}
                              alt={`New gallery ${index + 1}`}
                              className="w-full h-24 object-cover rounded-lg border"
                            />
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => removeGalleryImage(image.id)}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Gallery Image Titles */}
              <Card className="border-2 border-orange-100 dark:border-orange-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-orange-600" />
                    Gallery Image Titles
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="gallery_image_titles"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Gallery Image Titles (Optional)</FormLabel>
                        <div className="space-y-2">
                          {field.value.map((title, index) => (
                            <div key={index} className="flex gap-2">
                              <FormControl>
                                <Input
                                  placeholder={`Enter gallery image title ${
                                    index + 1
                                  }`}
                                  value={title}
                                  onChange={(e) => {
                                    const newTitles = [...field.value];
                                    newTitles[index] = e.target.value;
                                    field.onChange(newTitles);
                                  }}
                                  className="focus:ring-orange-500 focus:border-orange-500"
                                />
                              </FormControl>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const newTitles = field.value.filter(
                                    (_, i) => i !== index
                                  );
                                  field.onChange(newTitles);
                                }}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                          {field.value.length < 20 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                field.onChange([...field.value, ""]);
                              }}
                              className="mt-2"
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Add Gallery Title
                            </Button>
                          )}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Campaign Settings */}
              <Card className="border-2 border-indigo-100 dark:border-indigo-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-indigo-600" />
                    Campaign Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="ending_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Campaign End Date *</FormLabel>
                        <FormControl>
                          <Input
                            type="datetime-local"
                            {...field}
                            min={new Date().toISOString().slice(0, 16)}
                            className="focus:ring-indigo-500 focus:border-indigo-500"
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
                        <FormLabel>Status</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="focus:ring-indigo-500 focus:border-indigo-500 w-full">
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                            <SelectItem value="expired">Expired</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="is_show_home_page"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Show on Home Page
                          </FormLabel>
                          <p className="text-sm text-muted-foreground">
                            Display this campaign on the home page
                          </p>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Selected Products */}
              <Card className="border-2 border-rose-100 dark:border-rose-900">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Search className="h-5 w-5 text-rose-600" />
                      Products ({selectedProducts.length})
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowProductSearch(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Products
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {selectedProducts.length === 0 ? (
                    <div className="text-center py-8">
                      <Search className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                      <p className="text-gray-500 dark:text-gray-400">
                        No products selected
                      </p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">
                        Click "Add Products" to select products for this
                        campaign
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {selectedProducts.map((product) => (
                        <div
                          key={product._id}
                          className="flex items-center justify-between p-3 border rounded-lg"
                        >
                          <div className="flex items-center gap-3">
                            {product.product_id.images &&
                              product.product_id.images.length > 0 && (
                                <img
                                  src={product.product_id.images[0]}
                                  alt={product.product_id.title}
                                  className="w-10 h-10 object-cover rounded"
                                />
                              )}
                            <div>
                              <p className="font-medium text-sm">
                                {product.product_id.title}
                              </p>
                              <p className="text-xs text-gray-500">
                                SKU: {product.SKU}
                              </p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeProduct(product._id)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                isSubmitting ||
                !form.formState.isValid ||
                existingCoverImages.length + coverImages.length === 0 ||
                selectedProducts.length === 0
              }
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              {isSubmitting ? "Updating..." : "Update Campaign"}
            </Button>
          </div>
        </form>
      </Form>

      {/* Product Search Modal */}
      {showProductSearch && (
        <ProductSearch
          onSelect={handleProductSelect}
          onSelectMultiple={handleProductsSelect}
          onClose={() => setShowProductSearch(false)}
          isBulkMode={true}
        />
      )}
    </div>
  );
}
