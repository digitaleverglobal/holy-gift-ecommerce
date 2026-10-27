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
  DollarSign,
  Globe,
  Eye,
  Copy,
  Check,
  Gift,
} from "lucide-react";

import {
  createCampaignFormSchema,
  CreateCampaignFormInput,
} from "../validation/campaign.validation";
import { campaignsApi } from "../lib/api/campaign";
import ProductSearch from "../../purchase/components/ProductSearch";
import { getFullUrl } from "@/lib/uploadToCloud";
import { generateSlug } from "../lib/utils/slugGenerator";
import { FormattedTextInput } from "@/components/ui/formatted-text-input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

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
  const [coverYouTubeUrls, setCoverYouTubeUrls] = useState<string[]>([]);
  const [galleryImages, setGalleryImages] = useState<FileWithPreview[]>([]);
  const [gallerySections, setGallerySections] = useState<
    {
      titles: string[];
      images: FileWithPreview[];
    }[]
  >([]);
  const [selectedProducts, setSelectedProducts] = useState<ProductVariant[]>(
    []
  );
  const [showProductSearch, setShowProductSearch] = useState(false);
  // Optional gift/bonus product included with any campaign purchase —
  // admin picks the product + which of its variants are giftable; the
  // customer chooses one of those variants at checkout.
  const [giftProduct, setGiftProduct] = useState<{
    product_id: string;
    title: string;
    image: string;
    variant_ids: string[];
    price: string;
    required_quantity: string;
    gift_quantity: string;
  } | null>(null);
  const [giftVariantOptions, setGiftVariantOptions] = useState<
    { variant_id: string; label: string; price: number }[]
  >([]);
  const [showGiftSearch, setShowGiftSearch] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [slugCopied, setSlugCopied] = useState(false);

  const form = useForm<CreateCampaignFormInput>({
    resolver: zodResolver(createCampaignFormSchema),
    defaultValues: {
      titles: [""],
      slug: "",
      cover_content_type: "images" as const,
      // Don't initialize gallery_sections - let it be undefined
      regular_price: 0,
      offer_price: undefined,
      is_show_home_page: false,
      ending_date: "",
      countdown_days: 0,
      countdown_hours: 0,
      countdown_minutes: 0,
      status: "active" as const,
    },
    mode: "onSubmit",
  });

  // Load form data from localStorage on mount
  useEffect(() => {
    const savedData = localStorage.getItem("campaign-create-draft");
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData);
        if (parsed.formData) {
          form.reset(parsed.formData);
        }
        if (parsed.selectedProducts) {
          setSelectedProducts(parsed.selectedProducts);
        }
        if (parsed.coverYouTubeUrls) {
          setCoverYouTubeUrls(parsed.coverYouTubeUrls);
        }
        toast.success("Draft campaign data loaded");
      } catch (error) {
        console.error("Error loading draft:", error);
      }
    }
  }, [form]);

  // Save form data to localStorage on change
  useEffect(() => {
    const subscription = form.watch((value) => {
      const draftData = {
        formData: value,
        selectedProducts,
        coverYouTubeUrls,
        timestamp: new Date().toISOString(),
      };
      localStorage.setItem("campaign-create-draft", JSON.stringify(draftData));
    });
    return () => subscription.unsubscribe();
  }, [form, selectedProducts, coverYouTubeUrls]);

  // Auto-generate slug from first title
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "titles" && value.titles && value.titles[0]) {
        const firstTitle = value.titles[0];
        if (firstTitle && firstTitle.trim()) {
          const autoSlug = generateSlug(firstTitle);
          if (!form.getValues("slug") || form.formState.dirtyFields.titles) {
            form.setValue("slug", autoSlug, { shouldValidate: true });
          }
        }
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

  // Copy campaign URL to clipboard
  const handleCopySlug = async () => {
    const slug = form.getValues("slug");
    if (slug) {
      const baseUrl = window.location.origin;
      const campaignUrl = `${baseUrl}/campaign/${slug}`;
      try {
        await navigator.clipboard.writeText(campaignUrl);
        setSlugCopied(true);
        toast.success("Campaign URL copied to clipboard!");
        setTimeout(() => setSlugCopied(false), 2000);
      } catch (error) {
        toast.error("Failed to copy URL");
      }
    }
  };

  // Handle preview - warn if not created yet
  const handlePreview = () => {
    toast.warning("Please create the campaign first before previewing");
  };

  // Debug form state
  const watchedValues = form.watch();
  const formErrors = form.formState.errors;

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

  // Load all variants of the gift product (labels + prices) for the
  // giftable-variant checklist
  const fetchGiftVariantOptions = async (productId: string) => {
    const res = await fetch(
      `/api/admin/products/variants?product_id=${productId}&limit=100&include_inactive=true`,
      { cache: "no-store" },
    );
    const json = await res.json();
    const variants = json?.data?.variants || [];
    return variants.map((v: any) => ({
      variant_id: String(v._id),
      label:
        (v.variant_attributes || []).filter(Boolean).join(" • ") || v.SKU,
      price: Number(v.special_price || v.regular_price || 0),
    }));
  };

  const handleGiftProductSelect = async (product: ProductVariant) => {
    const productId = String(product.product_id?._id || "");
    setShowGiftSearch(false);
    if (!productId) return;
    try {
      const options = await fetchGiftVariantOptions(productId);
      setGiftVariantOptions(options);
      setGiftProduct({
        product_id: productId,
        title: product.product_id?.title || "",
        image: product.product_id?.images?.[0] || "",
        variant_ids: options.map((o: any) => o.variant_id),
        price: "",
        required_quantity: "1",
        gift_quantity: "1",
      });
    } catch {
      toast.error("Failed to load product variants");
    }
  };

  const toggleGiftVariant = (variantId: string) => {
    setGiftProduct((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        variant_ids: prev.variant_ids.includes(variantId)
          ? prev.variant_ids.filter((id) => id !== variantId)
          : [...prev.variant_ids, variantId],
      };
    });
  };

  // Handle form submission
  const onSubmit = async (data: CreateCampaignFormInput) => {
    // Clear empty gallery sections from form state before validation
    const currentFormSections = form.getValues("gallery_sections") || [];
    const validFormSections = currentFormSections.filter((section) => {
      const titles = section.titles || [];
      // Only keep sections that have at least one valid title (>= 2 chars)
      return titles.some((t) => t && t.trim().length >= 2);
    });

    // If no valid sections, clear the field entirely (set to undefined)
    if (validFormSections.length === 0) {
      form.unregister("gallery_sections");
    } else {
      form.setValue("gallery_sections", validFormSections);
    }

    // Trigger form validation for all fields (except gallery_sections which we just cleaned)
    const isValid = await form.trigger();
    if (!isValid) {
      // Find the first error and scroll to it
      const firstError = Object.keys(form.formState.errors)[0];
      if (firstError) {
        const errorElement = document.querySelector(
          `[name="${firstError}"], [data-field="${firstError}"]`
        );
        if (errorElement) {
          errorElement.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
      toast.error("Please fix all validation errors before submitting");
      return;
    }

    // Validate cover content based on type
    if (data.cover_content_type === "images" && coverImages.length === 0) {
      toast.error("Please upload at least one cover image");
      return;
    } else if (data.cover_content_type === "youtube") {
      const validYouTubeUrls = coverYouTubeUrls.filter(
        (url) => url.trim() !== ""
      );
      if (validYouTubeUrls.length === 0) {
        toast.error("Please add at least one YouTube URL");
        return;
      }
    }

    if (selectedProducts.length === 0) {
      toast.error("Please select at least one product for the campaign");
      return;
    }

    // Validate the gift product if configured
    if (giftProduct) {
      if (giftProduct.variant_ids.length === 0) {
        toast.error("Please select at least one gift variant");
        return;
      }
      if (
        giftProduct.price.trim() === "" ||
        isNaN(parseFloat(giftProduct.price)) ||
        parseFloat(giftProduct.price) < 0
      ) {
        toast.error("Please provide a valid gift product price");
        return;
      }
      if (
        parseInt(giftProduct.required_quantity, 10) < 1 ||
        parseInt(giftProduct.gift_quantity, 10) < 1
      ) {
        toast.error("Buy/gift quantities must be at least 1");
        return;
      }
    }

    // Validate gallery sections - if section exists, it must have titles and images
    if (gallerySections.length > 0) {
      const galleryErrors: string[] = [];
      gallerySections.forEach((section, index) => {
        const sectionTitles =
          form.getValues(`gallery_sections.${index}.titles`) || [];
        const hasValidTitles = sectionTitles.some(
          (title) => title && title.trim().length >= 2
        );
        const hasImages = section.images.length > 0;

        if (!hasValidTitles && hasImages) {
          galleryErrors.push(
            `Gallery Section ${index + 1}: Images added but no valid title provided (titles must be at least 2 characters)`
          );
        }
        if (hasValidTitles && !hasImages) {
          galleryErrors.push(
            `Gallery Section ${index + 1}: Titles added but no images uploaded`
          );
        }
      });

      if (galleryErrors.length > 0) {
        toast.error(galleryErrors.join("\n"));
        return;
      }
    }

    setIsSubmitting(true);

    try {
      toast.loading("Preparing campaign data...");

      // Prepare FormData
      const formData = new FormData();

      // Add basic fields
      data.titles
        .filter((title) => title.trim().length > 0)
        .forEach((title) => {
          formData.append("titles", title);
        });

      // Add slug
      if (data.slug) {
        formData.append("slug", data.slug);
      }

      if (data.cover_content_type) {
        formData.append("cover_content_type", data.cover_content_type);
      }
      formData.append("regular_price", data.regular_price.toString());
      if (data.offer_price) {
        formData.append("offer_price", data.offer_price.toString());
      }
      formData.append("is_show_home_page", data.is_show_home_page.toString());
      if (data.ending_date) {
        formData.append("ending_date", data.ending_date);
      }
      // Build countdown_duration string from separate fields
      const days = data.countdown_days || 0;
      const hours = data.countdown_hours || 0;
      const minutes = data.countdown_minutes || 0;
      if (days > 0 || hours > 0 || minutes > 0) {
        const durationParts = [];
        if (days > 0) durationParts.push(`${days}d`);
        if (hours > 0) durationParts.push(`${hours}h`);
        if (minutes > 0) durationParts.push(`${minutes}m`);
        const countdownDuration = durationParts.join(" ");
        formData.append("countdown_duration", countdownDuration);
      }
      if (data.status) {
        formData.append("status", data.status);
      }

      // Add product variants
      selectedProducts.forEach((p) => {
        formData.append("product_variants", p._id);
      });

      // Add gift/bonus product if configured
      if (giftProduct) {
        formData.append(
          "gift_product",
          JSON.stringify({
            product_id: giftProduct.product_id,
            variant_ids: giftProduct.variant_ids,
            price: parseFloat(giftProduct.price) || 0,
            required_quantity: parseInt(giftProduct.required_quantity, 10) || 1,
            gift_quantity: parseInt(giftProduct.gift_quantity, 10) || 1,
          }),
        );
      }

      // Add cover images if cover_content_type is "images"
      if (data.cover_content_type === "images") {
        coverImages.forEach((image) => {
          formData.append("cover_image_files", image);
        });
      }

      // Add cover YouTube URLs if cover_content_type is "youtube"
      if (data.cover_content_type === "youtube") {
        coverYouTubeUrls.forEach((url) => {
          formData.append("cover_youtube_urls", url);
        });
      }

      // Add gallery sections (use titles from RHF form values to stay in sync)
      if (gallerySections.length > 0) {
        gallerySections.forEach((section, sectionIndex) => {
          const formTitles: string[] =
            form.getValues(`gallery_sections.${sectionIndex}.titles`) || [];
          const validTitles = formTitles.filter((title) =>
            (title || "").trim()
          );

          if (validTitles.length > 0 && section.images.length > 0) {
            // Add section titles from form-controlled values
            validTitles.forEach((title) => {
              formData.append(
                `gallery_sections[${sectionIndex}][titles]`,
                title
              );
            });

            // Add section images (from local state)
            section.images.forEach((image) => {
              formData.append(
                `gallery_sections[${sectionIndex}][images]`,
                image
              );
            });

            // Add button settings
            const buttonEnabled = form.getValues(
              `gallery_sections.${sectionIndex}.button_enabled`
            );
            const buttonText = form.getValues(
              `gallery_sections.${sectionIndex}.button_text`
            );
            const buttonPosition = form.getValues(
              `gallery_sections.${sectionIndex}.button_position`
            );

            if (buttonEnabled) {
              formData.append(
                `gallery_sections[${sectionIndex}][button_enabled]`,
                "true"
              );
              if (buttonText) {
                formData.append(
                  `gallery_sections[${sectionIndex}][button_text]`,
                  buttonText
                );
              }
              if (buttonPosition) {
                formData.append(
                  `gallery_sections[${sectionIndex}][button_position]`,
                  buttonPosition
                );
              }
            }
          }
        });
      }

      toast.dismiss();
      toast.loading("Creating campaign...");

      // Create campaign with FormData
      await campaignsApi.create(formData);

      toast.dismiss();
      toast.success("Campaign created successfully!");

      // Clear localStorage draft
      localStorage.removeItem("campaign-create-draft");
      localStorage.removeItem("campaign-preview-draft");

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
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold ">Create New Campaign</h1>
          <p className="text-muted-foreground text-sm">
            Create engaging marketing campaigns for your products
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={handlePreview}
          disabled={!form.getValues("slug")}
        >
          <Eye className="h-4 w-4 mr-2" />
          Preview Campaign
        </Button>
      </div>

      {/* Validation Error Summary */}
      {Object.keys(formErrors).length > 0 && (
        <Card className="border-red-200 bg-red-50 dark:bg-red-950 dark:border-red-900">
          <CardContent className="pt-6">
            <h3 className="font-semibold text-red-800 dark:text-red-200 mb-2">
              Please fix the following errors:
            </h3>
            <ul className="list-disc list-inside text-sm text-red-700 dark:text-red-300 space-y-1">
              {Object.entries(formErrors).map(([field, error]) => {
                // Handle different error structures from zod/react-hook-form
                let errorMessage = `Invalid ${field}`;

                if (typeof error === "object") {
                  if ("message" in error) {
                    errorMessage = error.message as string;
                  } else if (Array.isArray(error)) {
                    // Handle zod array errors
                    errorMessage = error
                      .map((e: any) => e?.message || "")
                      .filter(Boolean)
                      .join(", ") || `Invalid ${field}`;
                  }
                } else if (typeof error === "string") {
                  errorMessage = error;
                }

                return <li key={field}>{errorMessage}</li>;
              })}
            </ul>
          </CardContent>
        </Card>
      )}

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
                              {/* <FormControl>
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
                              </FormControl> */}
                              <FormattedTextInput
                                value={title}
                                onChange={(newValue) => {
                                  const newTitles = [...field.value];
                                  newTitles[index] = newValue;
                                  field.onChange(newTitles);
                                }}
                                placeholder={`Enter campaign title ${
                                  index + 1
                                }`}
                                className="w-full"
                              />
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

                  {/* Campaign Slug */}
                  <FormField
                    control={form.control}
                    name="slug"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Campaign Slug *</FormLabel>
                        <div className="flex gap-2">
                          <FormControl>
                            <Input
                              placeholder="campaign-slug"
                              {...field}
                              className="focus:ring-purple-500 focus:border-purple-500 font-mono text-sm"
                            />
                          </FormControl>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleCopySlug}
                            disabled={!field.value}
                            className="flex-shrink-0"
                          >
                            {slugCopied ? (
                              <Check className="h-4 w-4 text-green-600" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Auto-generated from title. URL:{" "}
                          <span className="font-mono">
                            {typeof window !== "undefined"
                              ? window.location.origin
                              : ""}
                            /campaign/{field.value || "slug"}
                          </span>
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Cover Content Type Selection */}
              <Card className="border-2 border-purple-100 dark:border-purple-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageIcon className="h-5 w-5 text-purple-600" />
                    Cover Content Type
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="cover_content_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Choose Cover Content Type *</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="focus:ring-purple-500 focus:border-purple-500">
                              <SelectValue placeholder="Select cover content type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="images">Cover Images</SelectItem>
                            <SelectItem value="youtube">
                              YouTube Videos
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Cover Images - Show when images is selected */}
              {form.watch("cover_content_type") === "images" && (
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
              )}

              {/* Cover YouTube URLs - Show when youtube is selected */}
              {form.watch("cover_content_type") === "youtube" && (
                <Card className="border-2 border-red-100 dark:border-red-900">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Globe className="h-5 w-5 text-red-600" />
                      Add YouTube URLs
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-4">
                      <FormLabel>YouTube URLs *</FormLabel>
                      {coverYouTubeUrls.map((url, index) => (
                        <div key={index} className="flex gap-2">
                          <Input
                            placeholder={`Enter YouTube URL ${index + 1}`}
                            value={url}
                            onChange={(e) => {
                              const newUrls = [...coverYouTubeUrls];
                              newUrls[index] = e.target.value;
                              setCoverYouTubeUrls(newUrls);
                            }}
                            className="focus:ring-red-500 focus:border-red-500"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const newUrls = coverYouTubeUrls.filter(
                                (_, i) => i !== index
                              );
                              setCoverYouTubeUrls(newUrls);
                            }}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                      {coverYouTubeUrls.length === 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setCoverYouTubeUrls([""])}
                          className="w-full"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add First YouTube URL
                        </Button>
                      )}
                      {coverYouTubeUrls.length > 0 &&
                        coverYouTubeUrls.length < 10 && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                              setCoverYouTubeUrls([...coverYouTubeUrls, ""])
                            }
                            className="w-full"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Add YouTube URL
                          </Button>
                        )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Gallery Sections */}
              <Card className="border-2 border-emerald-100 dark:border-emerald-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageIcon className="h-5 w-5 text-emerald-600" />
                    Gallery Sections (Optional)
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    If you add a gallery section, you must provide at least one
                    title (min 2 characters) and at least one image. Partial
                    sections will not be saved.
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {gallerySections.map((section, sectionIndex) => (
                    <div
                      key={sectionIndex}
                      className="border rounded-lg p-4 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">
                          Gallery Section {sectionIndex + 1}
                        </h4>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const newSections = gallerySections.filter(
                              (_, i) => i !== sectionIndex
                            );
                            setGallerySections(newSections);
                            // Also update form state if it exists
                            const currentFormSections =
                              form.getValues("gallery_sections");
                            if (currentFormSections && currentFormSections.length > 0) {
                              form.setValue(
                                "gallery_sections",
                                currentFormSections.filter(
                                  (_, i) => i !== sectionIndex
                                )
                              );
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      {/* Section Titles */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm font-medium">
                            Section Titles *
                          </Label>
                          <span className="text-xs text-muted-foreground">
                            At least one title required (min 2 characters)
                          </span>
                        </div>
                        {form
                          .watch(`gallery_sections.${sectionIndex}.titles`)
                          ?.map((_, titleIndex) => (
                            <div key={titleIndex} className="space-y-2">
                              {/* Title label and delete button */}
                              <div className="flex items-center justify-between">
                                <span className="text-xs text-muted-foreground">
                                  Title {titleIndex + 1}
                                </span>
                                {(
                                  form.watch(
                                    `gallery_sections.${sectionIndex}.titles`
                                  ) || []
                                ).length > 1 && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      const currentTitles =
                                        form.watch(
                                          `gallery_sections.${sectionIndex}.titles`
                                        ) || [];
                                      const newTitles = currentTitles.filter(
                                        (_, i) => i !== titleIndex
                                      );
                                      form.setValue(
                                        `gallery_sections.${sectionIndex}.titles`,
                                        newTitles
                                      );
                                    }}
                                    className="h-7"
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>

                              {/* FormattedTextInput instead of Input */}
                              <FormField
                                control={form.control}
                                name={`gallery_sections.${sectionIndex}.titles.${titleIndex}`}
                                render={({ field }) => (
                                  <FormItem className="flex-1">
                                    <FormControl>
                                      <FormattedTextInput
                                        value={field.value || ""}
                                        onChange={field.onChange}
                                        placeholder={`Section title ${
                                          titleIndex + 1
                                        }`}
                                        className="focus:ring-blue-500 focus:border-blue-500"
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </div>
                          ))}
                        {/* Add Title button remains the same */}
                        {(
                          form.watch(
                            `gallery_sections.${sectionIndex}.titles`
                          ) || []
                        ).length < 5 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const currentTitles =
                                form.watch(
                                  `gallery_sections.${sectionIndex}.titles`
                                ) || [];
                              form.setValue(
                                `gallery_sections.${sectionIndex}.titles`,
                                [...currentTitles, ""]
                              );
                            }}
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Add Title
                          </Button>
                        )}
                      </div>

                      {/* Section Images */}
                      <div>
                        <Label className="text-sm font-medium">
                          Section Images *
                          <span className="text-xs text-muted-foreground font-normal ml-2">
                            (At least one image required if section titles are
                            provided)
                          </span>
                        </Label>
                        <div className="mt-2 border-2 border-dashed border-gray-300 rounded-lg p-4">
                          <input
                            type="file"
                            multiple
                            accept="image/*"
                            onChange={(e) => {
                              const files = Array.from(e.target.files || []);
                              const newImages = files.map((file) => {
                                const id = Math.random()
                                  .toString(36)
                                  .substr(2, 9);
                                return Object.assign(file, {
                                  preview: URL.createObjectURL(file),
                                  id,
                                });
                              });
                              const newSections = [...gallerySections];
                              newSections[sectionIndex].images = [
                                ...newSections[sectionIndex].images,
                                ...newImages,
                              ];
                              setGallerySections(newSections);
                            }}
                            className="hidden"
                            id={`gallery-section-${sectionIndex}`}
                          />
                          <label
                            htmlFor={`gallery-section-${sectionIndex}`}
                            className="cursor-pointer flex flex-col items-center justify-center"
                          >
                            <Upload className="h-8 w-8 text-gray-400 mb-2" />
                            <span className="text-sm text-gray-600">
                              Click to upload images for this section
                            </span>
                            <span className="text-xs text-gray-500 mt-1">
                              PNG, JPG, GIF up to 5MB each (Max 20 images per
                              section)
                            </span>
                          </label>
                        </div>

                        {/* Display section images */}
                        {section.images.length > 0 && (
                          <div className="mt-4 grid grid-cols-3 gap-4">
                            {section.images.map((image) => (
                              <div key={image.id} className="relative group">
                                <img
                                  src={image.preview}
                                  alt="Section preview"
                                  className="w-full h-24 object-cover rounded-lg border"
                                />
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => {
                                    const newSections = [...gallerySections];
                                    newSections[sectionIndex].images =
                                      newSections[sectionIndex].images.filter(
                                        (img) => img.id !== image.id
                                      );
                                    setGallerySections(newSections);
                                  }}
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Button Settings */}
                      <div className="space-y-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm font-medium">
                            Order Button
                          </Label>
                          <FormField
                            control={form.control}
                            name={`gallery_sections.${sectionIndex}.button_enabled`}
                            render={({ field }) => (
                              <FormItem className="flex items-center space-x-2">
                                <FormControl>
                                  <Switch
                                    checked={field.value || false}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                        </div>

                        {form.watch(
                          `gallery_sections.${sectionIndex}.button_enabled`
                        ) && (
                          <>
                            <FormField
                              control={form.control}
                              name={`gallery_sections.${sectionIndex}.button_text`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-xs">
                                    Button Text
                                  </FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      placeholder="e.g., অর্ডার করুন"
                                      maxLength={50}
                                      className="text-sm"
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name={`gallery_sections.${sectionIndex}.button_position`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-xs">
                                    Button Position
                                  </FormLabel>
                                  <Select
                                    onValueChange={field.onChange}
                                    defaultValue={field.value || "bottom"}
                                  >
                                    <FormControl>
                                      <SelectTrigger className="text-sm">
                                        <SelectValue placeholder="Select position" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="top">
                                        Top of Gallery
                                      </SelectItem>
                                      <SelectItem value="bottom">
                                        Bottom of Gallery
                                      </SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </>
                        )}
                      </div>
                    </div>
                  ))}

                  {gallerySections.length < 10 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        const newSections = [
                          ...gallerySections,
                          { titles: [""], images: [] },
                        ];
                        setGallerySections(newSections);
                        // Initialize form structure for the new section
                        const currentFormSections =
                          form.getValues("gallery_sections") || [];
                        form.setValue("gallery_sections", [
                          ...currentFormSections,
                          { titles: [] }, // Start with empty array, no invalid values
                        ]);
                      }}
                      className="w-full"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Gallery Section
                    </Button>
                  )}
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

                  <div className="space-y-2">
                    <FormLabel>Countdown Timer Duration (Optional)</FormLabel>
                    <div className="grid grid-cols-3 gap-3">
                      <FormField
                        control={form.control}
                        name="countdown_days"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">Days</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="0"
                                max="365"
                                placeholder="0"
                                {...field}
                                value={field.value || 0}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value) || 0)
                                }
                                className="focus:ring-indigo-500 focus:border-indigo-500"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="countdown_hours"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">Hours</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="0"
                                max="23"
                                placeholder="0"
                                {...field}
                                value={field.value || 0}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value) || 0)
                                }
                                className="focus:ring-indigo-500 focus:border-indigo-500"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="countdown_minutes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">Minutes</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="0"
                                max="59"
                                placeholder="0"
                                {...field}
                                value={field.value || 0}
                                onChange={(e) =>
                                  field.onChange(parseInt(e.target.value) || 0)
                                }
                                className="focus:ring-indigo-500 focus:border-indigo-500"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Timer will loop when it reaches zero. Set all to 0 to
                      disable.
                    </p>
                  </div>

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

              {/* Pricing */}
              <Card className="border-2 border-green-100 dark:border-green-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-green-600" />
                    Campaign Pricing
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="regular_price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Regular Price *</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseFloat(e.target.value) || 0)
                            }
                            className="focus:ring-green-500 focus:border-green-500"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="offer_price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Offer Price (Optional)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            {...field}
                            onChange={(e) =>
                              field.onChange(
                                e.target.value
                                  ? parseFloat(e.target.value)
                                  : undefined
                              )
                            }
                            className="focus:ring-green-500 focus:border-green-500"
                          />
                        </FormControl>
                        <FormMessage />
                        {field.value &&
                          form.watch("regular_price") &&
                          field.value >= form.watch("regular_price") && (
                            <p className="text-sm text-red-600">
                              Offer price must be less than regular price
                            </p>
                          )}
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
                                  src={getFullUrl(product.product_id.images[0])}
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

              {/* Gift Product (Bonus) */}
              <Card className="border-2 border-amber-100 dark:border-amber-900">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Gift className="h-5 w-5 text-amber-600" />
                      Gift Product (Bonus)
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowGiftSearch(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      {giftProduct ? "Change Gift" : "Add Gift"}
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {giftProduct ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          {giftProduct.image && (
                            <img
                              src={getFullUrl(giftProduct.image)}
                              alt={giftProduct.title}
                              className="w-10 h-10 object-cover rounded"
                            />
                          )}
                          <div>
                            <p className="font-medium text-sm">
                              {giftProduct.title}
                            </p>
                            <p className="text-xs text-gray-500">
                              {giftProduct.variant_ids.length} giftable
                              variant
                              {giftProduct.variant_ids.length !== 1 ? "s" : ""}
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setGiftProduct(null);
                            setGiftVariantOptions([]);
                          }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>

                      {/* Giftable variants — the customer picks one at checkout */}
                      {giftVariantOptions.length > 0 && (
                        <div className="space-y-2">
                          <Label className="text-sm font-medium">
                            Giftable variants{" "}
                            <span className="text-red-500">*</span>
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            Select which variants (e.g. M / XL / XXL) the
                            customer can choose from.
                          </p>
                          <div className="space-y-1 max-h-44 overflow-y-auto border rounded-lg p-2">
                            {giftVariantOptions.map((option) => (
                              <label
                                key={option.variant_id}
                                className="flex items-center justify-between gap-3 p-2 rounded hover:bg-gray-50 cursor-pointer"
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <Checkbox
                                    checked={giftProduct.variant_ids.includes(
                                      option.variant_id,
                                    )}
                                    onCheckedChange={() =>
                                      toggleGiftVariant(option.variant_id)
                                    }
                                  />
                                  <span className="text-sm truncate">
                                    {option.label}
                                  </span>
                                </span>
                                <span className="text-xs text-gray-500 flex-shrink-0">
                                  ৳{option.price}
                                </span>
                              </label>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="space-y-1">
                          <Label htmlFor="gift_price">
                            Gift Price (৳){" "}
                            <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            id="gift_price"
                            type="number"
                            min="0"
                            step="0.01"
                            value={giftProduct.price}
                            onChange={(e) =>
                              setGiftProduct((prev) =>
                                prev
                                  ? { ...prev, price: e.target.value }
                                  : prev,
                              )
                            }
                            placeholder="0.00"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="gift_buy_qty">Buy Quantity (X)</Label>
                          <Input
                            id="gift_buy_qty"
                            type="number"
                            min="1"
                            value={giftProduct.required_quantity}
                            onChange={(e) =>
                              setGiftProduct((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      required_quantity: e.target.value,
                                    }
                                  : prev,
                              )
                            }
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="gift_get_qty">
                            Gift Quantity (Y)
                          </Label>
                          <Input
                            id="gift_get_qty"
                            type="number"
                            min="1"
                            value={giftProduct.gift_quantity}
                            onChange={(e) =>
                              setGiftProduct((prev) =>
                                prev
                                  ? { ...prev, gift_quantity: e.target.value }
                                  : prev,
                              )
                            }
                          />
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Buy X get Y: when a customer buys{" "}
                        {parseInt(giftProduct.required_quantity, 10) || 1} of
                        any campaign product, they get{" "}
                        {parseInt(giftProduct.gift_quantity, 10) || 1} gift
                        unit(s) at the gift price.
                      </p>
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <Gift className="mx-auto h-10 w-10 text-gray-400 mb-3" />
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        No gift product selected
                      </p>
                      <p className="text-xs text-gray-400 dark:text-gray-500">
                        Optional: a bonus product added to the order at a
                        special minimum price, no matter which campaign product
                        the customer buys.
                      </p>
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

      {/* Gift Product Search Modal — inactive products included */}
      {showGiftSearch && (
        <ProductSearch
          includeInactive
          onSelect={handleGiftProductSelect}
          onClose={() => setShowGiftSearch(false)}
        />
      )}
    </div>
  );
}
