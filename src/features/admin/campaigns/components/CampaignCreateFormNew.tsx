"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import dynamic from "next/dynamic";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

// Dynamically import JoditEditor to avoid SSR issues
const JoditEditor = dynamic(() => import("jodit-react"), { ssr: false });

type CreateCampaignForm = CreateCampaignFormInput;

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
  const [campaignImages, setCampaignImages] = useState<FileWithPreview[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<ProductVariant[]>(
    []
  );
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CreateCampaignForm>({
    resolver: zodResolver(createCampaignFormSchema),
    defaultValues: {
      title: "",
      description: "",
      is_show_home_page: false,
      ending_date: "",
      status: "active" as const,
    },
    mode: "onChange",
  });

  // Campaign images dropzone
  const onImagesDrop = useCallback((acceptedFiles: File[]) => {
    const newImages = acceptedFiles.map((file) => {
      const id = Math.random().toString(36).substr(2, 9);
      return Object.assign(file, {
        preview: URL.createObjectURL(file),
        id,
      });
    });

    setCampaignImages((prev) => [...prev, ...newImages]);
  }, []);

  const {
    getRootProps: getImagesRootProps,
    getInputProps: getImagesInputProps,
    isDragActive: isImagesDragActive,
  } = useDropzone({
    onDrop: onImagesDrop,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".gif", ".webp"],
    },
    maxFiles: 10,
    maxSize: 5 * 1024 * 1024, // 5MB per file
  });

  // Remove image
  const removeImage = (id: string) => {
    setCampaignImages((prev) => {
      const image = prev.find((img) => img.id === id);
      if (image) {
        URL.revokeObjectURL(image.preview);
      }
      return prev.filter((img) => img.id !== id);
    });
  };

  // Reorder images
  const moveImage = (dragIndex: number, hoverIndex: number) => {
    setCampaignImages((prev) => {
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
  const onSubmit = async (data: CreateCampaignForm) => {
    console.log("Form submitted with data:", data);
    console.log("Campaign images:", campaignImages.length);
    console.log("Selected products:", selectedProducts.length);
    console.log("Description length:", data.description.length);

    // Validation checks
    if (campaignImages.length === 0) {
      toast.error("Please upload at least one campaign image");
      return;
    }

    if (selectedProducts.length === 0) {
      toast.error("Please select at least one product for the campaign");
      return;
    }

    if (data.description.length < 10) {
      toast.error("Description must be at least 10 characters long");
      return;
    }

    setIsSubmitting(true);

    try {
      toast.loading("Uploading images...");

      // Upload images to Cloudinary
      const imageUrls: string[] = [];
      for (const image of campaignImages) {
        console.log("Uploading image:", image.name);
        const imageUrl = await uploadToCloudinary(image);
        imageUrls.push(imageUrl);
        console.log("Image uploaded:", imageUrl);
      }

      toast.dismiss();
      toast.loading("Creating campaign...");

      // Prepare campaign data
      const campaignData = {
        title: data.title,
        description: data.description,
        images: imageUrls,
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
        <div>
          <h1 className="text-2xl font-semibold ">Create New Campaign</h1>
          <p className="text-muted-foreground text-sm">
            Create engaging marketing campaigns for your products
          </p>
        </div>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit((data) => {
            console.log("Form onSubmit triggered");
            console.log("Form state:", form.formState);
            console.log("Form errors:", form.formState.errors);
            onSubmit(data);
          })}
          className="space-y-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Campaign Information */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="border-2 border-purple-100 dark:border-purple-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-purple-600" />
                    Campaign Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Campaign Title *</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter campaign title"
                            {...field}
                            className="focus:ring-purple-500 focus:border-purple-500"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Campaign Description *</FormLabel>
                        <FormControl>
                          <JoditEditor
                            value={field.value}
                            config={joditConfig}
                            onBlur={(newContent) => {
                              field.onChange(newContent);
                              setDescription(newContent);
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                              className="focus:ring-purple-500 focus:border-purple-500"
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
                              <SelectTrigger className="focus:ring-purple-500 focus:border-purple-500 w-full">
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
                  </div>

                  <FormField
                    control={form.control}
                    name="is_show_home_page"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-2">
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <FormLabel className="!mt-0">
                          Show on Home Page
                        </FormLabel>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Selected Products */}
              <Card className="border-2 border-green-100 dark:border-green-900">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Search className="h-5 w-5 text-green-600" />
                      Campaign Products ({selectedProducts.length})
                    </CardTitle>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowProductSearch(true)}
                      className="border-green-200 text-green-700 hover:bg-green-50"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Products
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {selectedProducts.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Search className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>No products selected</p>
                      <p className="text-sm">
                        Click "Add Products" to select products for this
                        campaign
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedProducts.map((product) => (
                        <div
                          key={product._id}
                          className="flex items-center justify-between p-3 border rounded-lg bg-green-50 dark:bg-green-950"
                        >
                          <div className="flex items-center space-x-3">
                            {product.product_id.images?.[0] ? (
                              <img
                                src={product.product_id.images[0]}
                                alt={product.product_id.title}
                                className="w-12 h-12 object-cover rounded-md"
                              />
                            ) : (
                              <div className="w-12 h-12 bg-gray-200 rounded-md flex items-center justify-center">
                                <ImageIcon className="w-6 h-6 text-gray-400" />
                              </div>
                            )}
                            <div>
                              <p className="font-medium">
                                {product.product_id.title}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                SKU: {product.SKU} | Stock: {product.stock}
                              </p>
                              <p className="text-sm font-semibold text-green-600">
                                ৳
                                {product.special_price || product.regular_price}
                              </p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeProduct(product._id)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Campaign Images */}
            <div className="space-y-6">
              <Card className="border-2 border-blue-100 dark:border-blue-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageIcon className="h-5 w-5 text-blue-600" />
                    Campaign Images ({campaignImages.length}/10)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Image Upload Area */}
                  <div
                    {...getImagesRootProps()}
                    className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                      isImagesDragActive
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950"
                        : "border-gray-300 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950"
                    }`}
                  >
                    <input {...getImagesInputProps()} />
                    <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {isImagesDragActive
                        ? "Drop images here..."
                        : "Drag & drop images or click to browse"}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Max 10 images, 5MB each
                    </p>
                  </div>

                  {/* Image Previews */}
                  {campaignImages.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-medium text-sm">Uploaded Images</h4>
                      <div className="space-y-2">
                        {campaignImages.map((image, index) => (
                          <div
                            key={image.id}
                            className="flex items-center space-x-3 p-2 border rounded-lg bg-blue-50 dark:bg-blue-950"
                          >
                            <div className="cursor-move">
                              <GripVertical className="h-4 w-4 text-gray-400" />
                            </div>
                            <img
                              src={image.preview}
                              alt={`Preview ${index + 1}`}
                              className="w-12 h-12 object-cover rounded-md"
                            />
                            <div className="flex-1">
                              <p className="text-sm font-medium">
                                Image {index + 1}
                              </p>
                              <p className="text-xs text-gray-500">
                                {(image.size / 1024 / 1024).toFixed(2)} MB
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeImage(image.id)}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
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
              disabled={isSubmitting || !form.formState.isValid}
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
