"use client";

import { useCallback, useState } from "react";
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
  createCampaignFormSchema,
  CreateCampaignFormInput,
} from "../validation/campaign.validation";
import { campaignsApi } from "../lib/api/campaign";
import { uploadToCloudinary } from "@/lib/cloudinary";
import ProductSearch from "../../purchase/components/ProductSearch";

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

export default function CreateCampaignPage() {
  const router = useRouter();
  const [coverImages, setCoverImages] = useState<FileWithPreview[]>([]);
  const [galleryImages, setGalleryImages] = useState<FileWithPreview[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<ProductVariant[]>(
    []
  );
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CreateCampaignFormInput>({
    resolver: zodResolver(createCampaignFormSchema),
    defaultValues: {
      titles: [""],
      gallery_image_titles: [],
      is_show_home_page: false,
      ending_date: "",
      status: "active" as const,
    },
    mode: "onChange",
  });

  // Debug form state
  const watchedValues = form.watch();
  const formErrors = form.formState.errors;

  console.log("Current form values:", watchedValues);
  console.log("Form errors:", formErrors);
  console.log("Form is valid:", form.formState.isValid);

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

  // Remove cover image
  const removeCoverImage = (id: string) => {
    setCoverImages((prev) => {
      const image = prev.find((img) => img.id === id);
      if (image) {
        URL.revokeObjectURL(image.preview);
      }
      return prev.filter((img) => img.id !== id);
    });
  };

  // Remove gallery image
  const removeGalleryImage = (id: string) => {
    setGalleryImages((prev) => {
      const image = prev.find((img) => img.id === id);
      if (image) {
        URL.revokeObjectURL(image.preview);
      }
      return prev.filter((img) => img.id !== id);
    });
  };

  // Reorder cover images
  const moveCoverImage = (dragIndex: number, hoverIndex: number) => {
    setCoverImages((prev) => {
      const dragImage = prev[dragIndex];
      const newImages = [...prev];
      newImages.splice(dragIndex, 1);
      newImages.splice(hoverIndex, 0, dragImage);
      return newImages;
    });
  };

  // Reorder gallery images
  const moveGalleryImage = (dragIndex: number, hoverIndex: number) => {
    setGalleryImages((prev) => {
      const dragImage = prev[dragIndex];
      const newImages = [...prev];
      newImages.splice(dragIndex, 1);
      newImages.splice(hoverIndex, 0, dragImage);
      return newImages;
    });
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
  const onSubmit = async (data: CreateCampaignFormInput) => {
    console.log("Form submitted with data:", data);
    console.log("Cover images:", coverImages.length);
    console.log("Gallery images:", galleryImages.length);
    console.log("Selected products:", selectedProducts.length);

    // Validation checks
    if (coverImages.length === 0) {
      toast.error("Please upload at least one cover image");
      return;
    }

    if (selectedProducts.length === 0) {
      toast.error("Please select at least one product for the campaign");
      return;
    }

    if (data.titles.some((title) => title.trim().length < 3)) {
      toast.error("All titles must be at least 3 characters long");
      return;
    }

    setIsSubmitting(true);

    try {
      toast.loading("Uploading cover images...");

      // Upload cover images to Cloudinary
      const coverImageUrls: string[] = [];
      for (const image of coverImages) {
        console.log("Uploading cover image:", image.name);
        const imageUrl = await uploadToCloudinary(image);
        coverImageUrls.push(imageUrl);
        console.log("Cover image uploaded:", imageUrl);
      }

      // Upload gallery images to Cloudinary
      const galleryImageUrls: string[] = [];
      if (galleryImages.length > 0) {
        toast.dismiss();
        toast.loading("Uploading gallery images...");
        for (const image of galleryImages) {
          console.log("Uploading gallery image:", image.name);
          const imageUrl = await uploadToCloudinary(image);
          galleryImageUrls.push(imageUrl);
          console.log("Gallery image uploaded:", imageUrl);
        }
      }

      toast.dismiss();
      toast.loading("Creating campaign...");

      // Prepare campaign data
      const campaignData = {
        titles: data.titles.filter((title) => title.trim().length > 0),
        cover_images: coverImageUrls,
        gallery_images: galleryImageUrls,
        gallery_image_titles: data.gallery_image_titles.filter(
          (title) => title.trim().length > 0
        ),
        is_show_home_page: data.is_show_home_page,
        ending_date: data.ending_date,
        product_variants: selectedProducts.map((p) => p._id),
        status: data.status,
      };

      console.log("Campaign data to be sent:", campaignData);

      // Create campaign
      await campaignsApi.create(campaignData);

      toast.dismiss();
      toast.success("Campaign created successfully!");
      router.push("/admin/promotion-management/campaign/campaign-list");
    } catch (error: any) {
      console.error("Error creating campaign:", error);
      toast.dismiss();
      toast.error(error.message || "Failed to create campaign");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold ">Create New Campaign</h1>
          <p className="text-muted-foreground text-sm">
            Create engaging marketing campaigns for your products
          </p>
        </div>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit, (errors) => {
            console.log("Form validation errors:", errors);
          })}
          className="space-y-6"
        >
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

                  {coverImages.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                      {coverImages.map((image, index) => (
                        <div key={image.id} className="relative group">
                          <img
                            src={image.preview}
                            alt={`Cover ${index + 1}`}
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

                  {galleryImages.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                      {galleryImages.map((image, index) => (
                        <div key={image.id} className="relative group">
                          <img
                            src={image.preview}
                            alt={`Gallery ${index + 1}`}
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
              disabled={isSubmitting}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              {isSubmitting ? "Creating..." : "Create Campaign"}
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
