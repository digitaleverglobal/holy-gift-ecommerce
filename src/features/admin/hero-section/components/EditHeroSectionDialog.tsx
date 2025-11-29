"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useDropzone } from "react-dropzone";
import { cn } from "@/lib/utils";
import {
  deleteFromCloudinaryByUrl,
  uploadToCloudinary,
} from "@/lib/cloudinary";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Loader2, Edit, ImageIcon, X, Search } from "lucide-react";

import {
  updateHeroSection,
  getHeroSectionById,
} from "../lib/api/heroSectionService";
import { UpdateHeroSectionRequest } from "../types/hero-section.types";
import { updateHeroSectionSchema } from "../validation/hero-section.validation";

interface FileWithPreview extends File {
  preview: string;
}

interface Product {
  _id: string;
  title: string;
  slug: string;
  images: string[];
  regular_price: number;
  special_price?: number;
  status: string;
}

interface EditHeroSectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
  heroSectionId: string | null;
}

export function EditHeroSectionDialog({
  open,
  onOpenChange,
  onSubmit,
  heroSectionId,
}: EditHeroSectionDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [bannerImage, setBannerImage] = useState<FileWithPreview | null>(null);
  const [currentImageUrl, setCurrentImageUrl] = useState<string>("");
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [openPopover1, setOpenPopover1] = useState(false);
  const [openPopover2, setOpenPopover2] = useState(false);
  const [openPopover3, setOpenPopover3] = useState(false);

  const form = useForm<UpdateHeroSectionRequest>({
    resolver: zodResolver(updateHeroSectionSchema),
    defaultValues: {
      banner_image: "",
      feature_product_1: "",
      feature_product_2: "",
      feature_product_3: "",
      status: "active",
    },
  });

  // Helper functions to get display values
  const getDisplayValue = (productId: string | undefined) => {
    if (!productId || productId === "none")
      return "None - Remove featured product";
    const product = availableProducts.find((p) => p._id === productId);
    return product ? product.title : "None - Remove featured product";
  };

  // Fetch available products when dialog opens
  useEffect(() => {
    if (open) {
      fetchAvailableProducts();
    }
  }, [open]);

  const fetchAvailableProducts = async () => {
    try {
      const response = await fetch(
        "/api/admin/products?limit=100&status=active"
      );
      const result = await response.json();
      if (result.success) {
        setAvailableProducts(result.data?.products || []);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
    }
  };

  // Image dropzone
  const onImageDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      const fileWithPreview = Object.assign(file, {
        preview: URL.createObjectURL(file),
      });
      setBannerImage(fileWithPreview);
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
    if (bannerImage) {
      URL.revokeObjectURL(bannerImage.preview);
      setBannerImage(null);
    }
    setCurrentImageUrl("");
  };

  // Load hero section data when dialog opens
  useEffect(() => {
    if (open && heroSectionId) {
      loadHeroSection();
    }
  }, [open, heroSectionId]);

  const loadHeroSection = async () => {
    if (!heroSectionId) return;

    setIsLoading(true);
    try {
      const response = await getHeroSectionById(heroSectionId);
      if (response.success) {
        const heroSection = response.data;
        form.reset({
          banner_image: heroSection.banner_image,
          feature_product_1: heroSection.feature_product_1 || "",
          feature_product_2: heroSection.feature_product_2 || "",
          feature_product_3: heroSection.feature_product_3 || "",
          status: heroSection.status,
        });
        setCurrentImageUrl(heroSection.banner_image);
      }
    } catch (error: any) {
      console.error("Error loading hero section:", error);
      toast.error("Failed to load hero section data");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (data: UpdateHeroSectionRequest) => {
    if (!heroSectionId) return;

    setIsSubmitting(true);
    let imageUrl: string | undefined;

    try {
      // Upload new image if provided
      if (bannerImage) {
        try {
          imageUrl = await uploadToCloudinary(bannerImage);
          // Delete old image if exists
          if (currentImageUrl) {
            try {
              await deleteFromCloudinaryByUrl(currentImageUrl);
            } catch (cleanupError) {
              console.error("Failed to cleanup old image:", cleanupError);
            }
          }
        } catch (error) {
          console.error("Image upload failed:", error);
          toast.error("Failed to upload banner image. Please try again.");
          setIsSubmitting(false);
          return;
        }
      }

      const submitData: UpdateHeroSectionRequest = {
        banner_image: imageUrl || currentImageUrl,
        feature_product_1:
          data.feature_product_1 &&
          data.feature_product_1 !== "none" &&
          data.feature_product_1.trim() !== ""
            ? data.feature_product_1
            : undefined,
        feature_product_2:
          data.feature_product_2 &&
          data.feature_product_2 !== "none" &&
          data.feature_product_2.trim() !== ""
            ? data.feature_product_2
            : undefined,
        feature_product_3:
          data.feature_product_3 &&
          data.feature_product_3 !== "none" &&
          data.feature_product_3.trim() !== ""
            ? data.feature_product_3
            : undefined,
        status: data.status,
      };

      const response = await updateHeroSection(heroSectionId, submitData);

      if (response.success) {
        toast.success("Hero section updated successfully");
        onSubmit();
        onOpenChange(false);
      }
    } catch (error: any) {
      console.error("Error updating hero section:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to update hero section"
      );

      // Cleanup uploaded image if update fails
      if (imageUrl) {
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

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      form.reset({
        banner_image: "",
        feature_product_1: "",
        feature_product_2: "",
        feature_product_3: "",
        status: "active",
      });
      setBannerImage(null);
      setCurrentImageUrl("");
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit className="h-5 w-5" />
            Edit Hero Section
          </DialogTitle>
          <DialogDescription>
            Update the hero section details.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(handleSubmit, (errors) => {
                console.log("Form validation errors:", errors);
              })}
              className="space-y-6"
            >
              <FormItem>
                <FormLabel>Banner Image *</FormLabel>
                {bannerImage || currentImageUrl ? (
                  <div className="relative">
                    <img
                      src={
                        bannerImage?.preview ||
                        currentImageUrl ||
                        "/placeholder.svg"
                      }
                      alt="Banner preview"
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
                        ? "Drop the banner image here..."
                        : "Drag & drop a banner image here, or click to select"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      PNG, JPG, GIF up to 5MB
                    </p>
                  </div>
                )}
                <FormDescription>
                  Upload a new banner image to replace the current one
                </FormDescription>
              </FormItem>

              <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
                <FormField
                  control={form.control}
                  name="feature_product_1"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Featured Product 1</FormLabel>
                      <Popover
                        open={openPopover1}
                        onOpenChange={setOpenPopover1}
                      >
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className="w-full justify-between border-purple-200 focus:border-purple-400"
                            >
                              {getDisplayValue(field.value)}
                              <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0" align="start">
                          <Command>
                            <CommandInput placeholder="Search products..." />
                            <CommandList onWheel={(e) => e.stopPropagation()}>
                              <CommandEmpty>No products found.</CommandEmpty>
                              <CommandGroup>
                                <CommandItem
                                  value="none"
                                  onSelect={() => {
                                    field.onChange("");
                                    setOpenPopover1(false);
                                  }}
                                >
                                  <span className="text-muted-foreground">
                                    None - Remove featured product
                                  </span>
                                </CommandItem>
                                {availableProducts.map((product) => (
                                  <CommandItem
                                    key={product._id}
                                    value={product.title}
                                    onSelect={() => {
                                      field.onChange(product._id);
                                      setOpenPopover1(false);
                                    }}
                                  >
                                    <div className="flex items-center gap-2">
                                      <img
                                        src={
                                          (product.images &&
                                            product.images[0]) ||
                                          "/placeholder.jpg"
                                        }
                                        alt={product.title || "Product"}
                                        className="w-8 h-8 object-cover rounded"
                                      />
                                      <div>
                                        <div className="font-medium max-w-sm truncate">
                                          {product.title || "Unknown Product"}
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                          ৳
                                          {product.special_price ||
                                            product.regular_price ||
                                            0}
                                        </div>
                                      </div>
                                    </div>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <FormDescription>
                        Select a product to feature or choose "None" to remove
                        the current featured product
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="feature_product_2"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Featured Product 2</FormLabel>
                      <Popover
                        open={openPopover2}
                        onOpenChange={setOpenPopover2}
                      >
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className="w-full justify-between border-purple-200 focus:border-purple-400"
                            >
                              {getDisplayValue(field.value)}
                              <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0" align="start">
                          <Command>
                            <CommandInput placeholder="Search products..." />
                            <CommandList onWheel={(e) => e.stopPropagation()}>
                              <CommandEmpty>No products found.</CommandEmpty>
                              <CommandGroup>
                                <CommandItem
                                  value="none"
                                  onSelect={() => {
                                    field.onChange("");
                                    setOpenPopover2(false);
                                  }}
                                >
                                  <span className="text-muted-foreground">
                                    None - Remove featured product
                                  </span>
                                </CommandItem>
                                {availableProducts.map((product) => (
                                  <CommandItem
                                    key={product._id}
                                    value={product.title}
                                    onSelect={() => {
                                      field.onChange(product._id);
                                      setOpenPopover2(false);
                                    }}
                                  >
                                    <div className="flex items-center gap-2">
                                      <img
                                        src={
                                          (product.images &&
                                            product.images[0]) ||
                                          "/placeholder.jpg"
                                        }
                                        alt={product.title || "Product"}
                                        className="w-8 h-8 object-cover rounded"
                                      />
                                      <div>
                                        <div className="font-medium max-w-sm truncate">
                                          {product.title || "Unknown Product"}
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                          ৳
                                          {product.special_price ||
                                            product.regular_price ||
                                            0}
                                        </div>
                                      </div>
                                    </div>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <FormDescription>
                        Select a product to feature or choose "None" to remove
                        the current featured product
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="feature_product_3"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Featured Product 3</FormLabel>
                      <Popover
                        open={openPopover3}
                        onOpenChange={setOpenPopover3}
                      >
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className="w-full justify-between border-purple-200 focus:border-purple-400"
                            >
                              {getDisplayValue(field.value)}
                              <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0" align="start">
                          <Command>
                            <CommandInput placeholder="Search products..." />
                            <CommandList onWheel={(e) => e.stopPropagation()}>
                              <CommandEmpty>No products found.</CommandEmpty>
                              <CommandGroup>
                                <CommandItem
                                  value="none"
                                  onSelect={() => {
                                    field.onChange("");
                                    setOpenPopover3(false);
                                  }}
                                >
                                  <span className="text-muted-foreground">
                                    None - Remove featured product
                                  </span>
                                </CommandItem>
                                {availableProducts.map((product) => (
                                  <CommandItem
                                    key={product._id}
                                    value={`${product.title || ""} ${
                                      product.slug || ""
                                    }`.trim()}
                                    onSelect={() => {
                                      field.onChange(product._id);
                                      setOpenPopover3(false);
                                    }}
                                  >
                                    <div className="flex items-center gap-2">
                                      <img
                                        src={
                                          (product.images &&
                                            product.images[0]) ||
                                          "/placeholder.jpg"
                                        }
                                        alt={product.title || "Product"}
                                        className="w-8 h-8 object-cover rounded"
                                      />
                                      <div>
                                        <div className="font-medium max-w-sm truncate">
                                          {product.title || "Unknown Product"}
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                          ৳
                                          {product.special_price ||
                                            product.regular_price ||
                                            0}
                                        </div>
                                      </div>
                                    </div>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <FormDescription>
                        Select a product to feature or choose "None" to remove
                        the current featured product
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="cursor-pointer border-purple-200 focus:border-purple-400">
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
                      Select the status of the hero section
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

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
                  disabled={isSubmitting}
                  className="cursor-pointer bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Edit className="mr-2 h-4 w-4" />
                      Update Hero Section
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
