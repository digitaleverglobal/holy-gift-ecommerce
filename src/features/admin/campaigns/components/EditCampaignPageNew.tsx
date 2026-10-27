"use client";

import { useCallback, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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
  editCampaignFormSchema,
  EditCampaignFormInput,
} from "../validation/campaign.validation";
import { campaignsApi } from "../lib/api/campaign";
import ProductSearch from "../../purchase/components/ProductSearch";
import { Campaign, PopulatedCampaign } from "../types/campaign.types";
import { getFullUrl } from "@/lib/uploadToCloud";
import { getProductVariants } from "../../purchase/lib/api/purchase.api";
import { FormattedTextInput } from "@/components/ui/formatted-text-input";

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
  const [coverYouTubeUrls, setCoverYouTubeUrls] = useState<string[]>(
    campaign.cover_youtube_urls || []
  );
  const [galleryImages, setGalleryImages] = useState<FileWithPreview[]>([]);
  const [gallerySections, setGallerySections] = useState<
    {
      titles: string[];
      images: FileWithPreview[];
      existingImages: string[]; // Track existing image URLs
    }[]
  >(
    campaign.gallery_sections?.map((section) => ({
      titles: section.titles || [section.title].filter(Boolean),
      images: [],
      existingImages: section.images || [], // Initialize with existing images
    })) || []
  );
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
  } | null>(() => {
    const initialGift = (campaign as any).gift_product;
    if (!initialGift) return null;
    const rawVariants = Array.isArray(initialGift.variant_ids)
      ? initialGift.variant_ids
      : initialGift.variant_id
        ? [initialGift.variant_id]
        : [];
    const variantIds = rawVariants
      .map((v: any) => String(v?._id ?? v))
      .filter((id: string) => id && id !== "undefined");
    if (variantIds.length === 0) return null;
    const populatedProduct =
      typeof initialGift.product_id === "object" ? initialGift.product_id : null;
    return {
      product_id: String(
        initialGift.product_id?._id ?? initialGift.product_id ?? "",
      ),
      title: populatedProduct?.title || "Gift product",
      image: populatedProduct?.images?.[0] || "",
      variant_ids: variantIds,
      price: String(initialGift.price ?? ""),
      required_quantity: String(initialGift.required_quantity ?? 1),
      gift_quantity: String(initialGift.gift_quantity ?? 1),
    };
  });
  const [giftVariantOptions, setGiftVariantOptions] = useState<
    { variant_id: string; label: string; price: number }[]
  >([]);
  const [showGiftSearch, setShowGiftSearch] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [slugCopied, setSlugCopied] = useState(false);

  const form = useForm<EditCampaignFormInput>({
    resolver: zodResolver(editCampaignFormSchema),
    defaultValues: {
      titles: campaign.titles || [""],
      cover_content_type: campaign.cover_content_type,
      gallery_sections: campaign.gallery_sections || [],
      gallery_image_titles: (campaign as any).gallery_image_titles || [],
      regular_price: (campaign as any).regular_price || 1, // Changed from 0 to 1 to avoid validation issues
      offer_price: (campaign as any).offer_price || undefined, // Changed from 0 to undefined for optional field
      is_show_home_page: (campaign as any).is_show_home_page ?? false,
      ending_date: (campaign as any).ending_date
        ? new Date(campaign.ending_date).toISOString().slice(0, 16)
        : "",
      countdown_days: (() => {
        const duration = (campaign as any).countdown_duration || "";
        const daysMatch = duration.match(/(\d+)d/);
        return daysMatch ? parseInt(daysMatch[1]) : 0;
      })(),
      countdown_hours: (() => {
        const duration = (campaign as any).countdown_duration || "";
        const hoursMatch = duration.match(/(\d+)h/);
        return hoursMatch ? parseInt(hoursMatch[1]) : 0;
      })(),
      countdown_minutes: (() => {
        const duration = (campaign as any).countdown_duration || "";
        const minutesMatch = duration.match(/(\d+)m/);
        return minutesMatch ? parseInt(minutesMatch[1]) : 0;
      })(),
      status: (campaign as any).status || "active",
    },
    mode: "onChange",
  });

  // Gallery sections field array
  const {
    fields: gallerySectionFields,
    append: appendGallerySection,
    remove: removeGallerySection,
  } = useFieldArray({
    control: form.control,
    name: "gallery_sections",
  });

  // Debug form state
  const watchedValues = form.watch();
  const formErrors = form.formState.errors;
  const regularPrice = form.watch("regular_price");
  const offerPrice = form.watch("offer_price");

  // console.log("Current form values:", watchedValues);
  // console.log("Form errors:", formErrors);
  // console.log("Form is valid:", form.formState.isValid);
  // console.log("Regular price:", regularPrice, "Type:", typeof regularPrice);
  // console.log("Offer price:", offerPrice, "Type:", typeof offerPrice);
  // console.log(
  //   "Offer price > 0?",
  //   offerPrice !== undefined && offerPrice !== null && offerPrice > 0
  // );
  // console.log(
  //   "Validation should apply?",
  //   offerPrice !== undefined && offerPrice !== null && offerPrice > 0
  // );
  if (offerPrice !== undefined && offerPrice !== null && offerPrice > 0) {
    console.log(
      "Price comparison:",
      offerPrice,
      "<",
      regularPrice,
      "=",
      offerPrice < regularPrice
    );
  }

  // Watch for cover content type changes to ensure proper initialization
  const coverContentType = form.watch("cover_content_type");
  useEffect(() => {
    if (coverContentType === "youtube" && coverYouTubeUrls.length === 0) {
      setCoverYouTubeUrls([""]);
    }
  }, [coverContentType, coverYouTubeUrls.length]);

  // Sync gallerySections state with form's gallery_sections field array
  useEffect(() => {
    const formSections = form.watch("gallery_sections") || [];

    // Sync when section count changes OR when titles within sections change
    const shouldSync =
      formSections.length !== gallerySections.length ||
      formSections.some((formSection, index) => {
        const stateSection = gallerySections[index];
        if (!stateSection) return true;

        // Check if titles array has changed
        const formTitles = formSection.titles || [];
        const stateTitles = stateSection.titles || [];

        return (
          formTitles.length !== stateTitles.length ||
          formTitles.some((title, i) => title !== stateTitles[i])
        );
      });

    if (shouldSync) {
      const newGallerySections = formSections.map((formSection, index) => {
        // Preserve existing section data if available
        if (gallerySections[index]) {
          return {
            ...gallerySections[index],
            titles: formSection.titles || gallerySections[index].titles,
          };
        }
        // Create new section entry
        return {
          titles: formSection.titles || [""],
          images: [],
          existingImages: [],
        };
      });
      setGallerySections(newGallerySections);
    }
  }, [form.watch("gallery_sections")]);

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

              // console.log("Found campaign products:", campaignProducts);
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

  // Handle copy slug URL with fallback for production
  const handleCopySlug = async () => {
    const slug = (campaign as any).slug;
    if (slug) {
      const url = `${
        process.env.NEXT_PUBLIC_BASE_URL || window.location.origin
      }/campaign/${slug}`;

      try {
        // Modern Clipboard API (preferred)
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(url);
          setSlugCopied(true);
          toast.success("Campaign URL copied to clipboard!");
          setTimeout(() => setSlugCopied(false), 2000);
        } else {
          // Fallback for older browsers or non-secure contexts
          const textArea = document.createElement("textarea");
          textArea.value = url;
          textArea.style.position = "fixed";
          textArea.style.left = "-999999px";
          textArea.style.top = "-999999px";
          document.body.appendChild(textArea);
          textArea.focus();
          textArea.select();

          const successful = document.execCommand("copy");
          textArea.remove();

          if (successful) {
            setSlugCopied(true);
            toast.success("Campaign URL copied to clipboard!");
            setTimeout(() => setSlugCopied(false), 2000);
          } else {
            throw new Error("Copy command failed");
          }
        }
      } catch (err) {
        console.error("Copy failed:", err);
        toast.error("Failed to copy URL. Please copy manually.");
      }
    }
  };

  // Handle preview
  const handlePreview = () => {
    const slug = (campaign as any).slug;
    if (slug) {
      window.open(`/campaign/${slug}`, "_blank");
    } else {
      toast.error("Campaign slug not found");
    }
  };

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

  // Populate the gift variant checklist for an existing gift on mount
  useEffect(() => {
    if (giftProduct?.product_id) {
      fetchGiftVariantOptions(giftProduct.product_id)
        .then(setGiftVariantOptions)
        .catch(() => setGiftVariantOptions([]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
  const onSubmit = async (data: EditCampaignFormInput) => {
    // Validate that at least one title is provided
    const validTitles = data.titles.filter((title) => title.trim() !== "");
    if (validTitles.length === 0) {
      toast.error("Please provide at least one campaign title");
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

    setIsSubmitting(true);

    try {
      toast.loading("Preparing campaign data...");

      // Prepare FormData
      const formData = new FormData();

      // Add basic fields
      validTitles.forEach((title) => {
        formData.append("titles", title);
      });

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

      // Add gift/bonus product — always send it (null when cleared) so the
      // server can remove an existing gift on update
      formData.append(
        "gift_product",
        JSON.stringify(
          giftProduct
            ? {
                product_id: giftProduct.product_id,
                variant_ids: giftProduct.variant_ids,
                price: parseFloat(giftProduct.price) || 0,
                required_quantity:
                  parseInt(giftProduct.required_quantity, 10) || 1,
                gift_quantity: parseInt(giftProduct.gift_quantity, 10) || 1,
              }
            : null,
        ),
      );

      // Handle cover content based on type
      if (data.cover_content_type === "images") {
        // Add existing cover images
        existingCoverImages.forEach((imageUrl) => {
          formData.append("existing_cover_images", imageUrl);
        });

        // Add new cover image files
        coverImages.forEach((image) => {
          formData.append("cover_image_files", image);
        });
      } else if (data.cover_content_type === "youtube") {
        // Add YouTube URLs
        coverYouTubeUrls.forEach((url) => {
          if (url.trim()) {
            formData.append("cover_youtube_urls", url);
          }
        });
      }

      // Add gallery sections
      // Get gallery sections from FORM state (for titles) and React state (for images)
      const formGallerySections = data.gallery_sections || [];

      if (formGallerySections.length > 0) {
        formGallerySections.forEach((formSection, sectionIndex) => {
          // Get titles from FORM state
          const validTitles = (formSection.titles || []).filter((title) =>
            title.trim()
          );

          // Get images from REACT state
          const reactSection = gallerySections[sectionIndex];

          console.log(`Section ${sectionIndex}:`, {
            validTitles,
            existingImagesCount: reactSection?.existingImages?.length || 0,
            newImagesCount: reactSection?.images?.length || 0,
          });

          if (validTitles.length > 0) {
            // Add section titles from form state
            validTitles.forEach((title) => {
              formData.append(
                `gallery_sections[${sectionIndex}][titles]`,
                title
              );
            });

            // Add existing images for this section from React state
            if (
              reactSection?.existingImages &&
              reactSection.existingImages.length > 0
            ) {
              reactSection.existingImages.forEach((imageUrl) => {
                formData.append(
                  `gallery_sections[${sectionIndex}][existing_images]`,
                  imageUrl
                );
              });
            }

            // Add new section images (File objects) from React state
            if (reactSection?.images && reactSection.images.length > 0) {
              reactSection.images.forEach((image, idx) => {
                console.log(`Image ${idx}:`, {
                  name: image.name,
                  type: image.type,
                  size: image.size,
                  isFile: image instanceof File,
                });
                // Just append the original File object directly
                formData.append(
                  `gallery_sections[${sectionIndex}][image_files]`,
                  image as File,
                  image.name
                );
              });
            }

            // Add button settings
            const buttonEnabled = formSection.button_enabled;
            const buttonText = formSection.button_text;
            const buttonPosition = formSection.button_position;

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
      toast.loading("Updating campaign...");

      // Update campaign with FormData
      await campaignsApi.update(campaign._id, formData);

      toast.dismiss();
      toast.success("Campaign updated successfully!");
      // router.push("/admin/promotion-management/campaign/campaign-list");
    } catch (error: any) {
      console.error("Error updating campaign:", error);
      toast.dismiss();
      toast.error(error.message || "Failed to update campaign");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold ">Edit Campaign</h1>
          <p className="text-muted-foreground text-sm">
            Update your marketing campaign details
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopySlug}
            disabled={!(campaign as any).slug}
          >
            {slugCopied ? (
              <Check className="h-4 w-4 mr-2 text-green-600" />
            ) : (
              <Copy className="h-4 w-4 mr-2" />
            )}
            Copy URL
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handlePreview}
            disabled={!(campaign as any).slug}
          >
            <Eye className="h-4 w-4 mr-2" />
            Preview Campaign
          </Button>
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
                        <div className="space-y-2">
                          {field.value.map((title, index) => (
                            <div key={index} className="flex gap-2">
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
                </CardContent>
              </Card>

              {/* Cover Content Type */}
              <Card className="border-2 border-green-100 dark:border-green-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageIcon className="h-5 w-5 text-green-600" />
                    Cover Content (Optional)
                  </CardTitle>
                  <p className="text-sm text-gray-600">
                    Add cover images or YouTube videos to showcase your
                    campaign. This section is optional.
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="cover_content_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Cover Content Type (Optional) - Current: {field.value}
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select cover content type (optional)" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="images">Images</SelectItem>
                            <SelectItem value="youtube">
                              YouTube Videos
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Cover Images - Show when cover_content_type is "images" */}
                  {form.watch("cover_content_type") === "images" && (
                    <div className="space-y-4">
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
                                  src={getFullUrl(imageUrl)}
                                  alt={`Current cover ${index + 1}`}
                                  className="w-full h-24 object-cover rounded-lg border"
                                />
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() =>
                                    removeExistingCoverImage(imageUrl)
                                  }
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
                          <h4 className="font-medium text-sm">
                            New Cover Images
                          </h4>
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
                    </div>
                  )}

                  {/* Cover YouTube URLs - Show when cover_content_type is "youtube" */}
                  {form.watch("cover_content_type") === "youtube" && (
                    <div className="space-y-4">
                      <h4 className="font-medium text-sm">YouTube URLs</h4>
                      <div className="space-y-2">
                        {(coverYouTubeUrls.length > 0
                          ? coverYouTubeUrls
                          : [""]
                        ).map((url, index) => (
                          <div key={index} className="flex gap-2">
                            <Input
                              value={url}
                              onChange={(e) => {
                                let newUrls = [...coverYouTubeUrls];
                                if (newUrls.length === 0) {
                                  newUrls = [""];
                                }
                                newUrls[index] = e.target.value;
                                setCoverYouTubeUrls(newUrls);
                              }}
                              placeholder="https://www.youtube.com/watch?v=..."
                              className="focus:ring-green-500 focus:border-green-500"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                if (coverYouTubeUrls.length > 0) {
                                  const newUrls = coverYouTubeUrls.filter(
                                    (_, i) => i !== index
                                  );
                                  setCoverYouTubeUrls(newUrls);
                                }
                              }}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                        {coverYouTubeUrls.length < 10 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              if (coverYouTubeUrls.length === 0) {
                                setCoverYouTubeUrls([""]);
                              } else {
                                setCoverYouTubeUrls([...coverYouTubeUrls, ""]);
                              }
                            }}
                            className="mt-2"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Add YouTube URL
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Gallery Sections */}
              <Card className="border-2 border-blue-100 dark:border-blue-900">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <ImageIcon className="h-5 w-5 text-blue-600" />
                      Gallery Sections
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        appendGallerySection({
                          titles: [""],
                          images: [],
                          image_titles: [],
                        })
                      }
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Section
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {gallerySectionFields.map((section, sectionIndex) => (
                    <div
                      key={section.id}
                      className="border rounded-lg p-4 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">
                          Gallery Section {sectionIndex + 1}
                        </h4>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => removeGallerySection(sectionIndex)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      {/* Section Titles */}
                      {/* <div className="space-y-2">
                        <Label className="text-sm font-medium">
                          Section Titles *
                        </Label>
                        {form
                          .watch(`gallery_sections.${sectionIndex}.titles`)
                          ?.map((_, titleIndex) => (
                            <div key={titleIndex} className="flex gap-2">
                              <FormField
                                control={form.control}
                                name={`gallery_sections.${sectionIndex}.titles.${titleIndex}`}
                                render={({ field }) => (
                                  <FormItem className="flex-1">
                                    <FormControl>
                                      <Input
                                        {...field}
                                        placeholder={`Section title ${
                                          titleIndex + 1
                                        }`}
                                        className="focus:ring-blue-500 focus:border-blue-500"
                                      />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                              {(
                                form.watch(
                                  `gallery_sections.${sectionIndex}.titles`
                                ) || []
                              ).length > 1 && (
                                <Button
                                  type="button"
                                  variant="outline"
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
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          ))}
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
                      </div> */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">
                          Section Titles *
                        </Label>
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
                      <div className="space-y-3">
                        <Label className="text-sm font-medium">
                          Section Images *
                        </Label>

                        {/* Existing images for this section */}
                        {gallerySections[sectionIndex]?.existingImages &&
                          gallerySections[sectionIndex].existingImages.length >
                            0 && (
                            <div className="space-y-2">
                              <Label className="text-xs text-gray-500">
                                Current Images
                              </Label>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                {gallerySections[
                                  sectionIndex
                                ].existingImages.map((imageUrl, imageIndex) => (
                                  <div
                                    key={imageUrl}
                                    className="relative group"
                                  >
                                    <img
                                      src={getFullUrl(imageUrl)}
                                      alt={`Gallery ${sectionIndex + 1} - ${
                                        imageIndex + 1
                                      }`}
                                      className="w-full h-20 object-cover rounded border"
                                    />
                                    <Button
                                      type="button"
                                      variant="destructive"
                                      size="sm"
                                      className="absolute top-1 right-1 h-5 w-5 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                      onClick={() => {
                                        const newSections = [
                                          ...gallerySections,
                                        ];
                                        newSections[
                                          sectionIndex
                                        ].existingImages = newSections[
                                          sectionIndex
                                        ].existingImages.filter(
                                          (_, i) => i !== imageIndex
                                        );
                                        setGallerySections(newSections);
                                      }}
                                    >
                                      <X className="h-3 w-3" />
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                        {/* New images for this section */}
                        {gallerySections[sectionIndex]?.images &&
                          gallerySections[sectionIndex].images.length > 0 && (
                            <div className="space-y-2">
                              <Label className="text-xs text-gray-500">
                                New Images
                              </Label>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                {gallerySections[sectionIndex].images.map(
                                  (image, imageIndex) => (
                                    <div
                                      key={image.id}
                                      className="relative group"
                                    >
                                      <img
                                        src={image.preview}
                                        alt={`New gallery ${
                                          sectionIndex + 1
                                        } - ${imageIndex + 1}`}
                                        className="w-full h-20 object-cover rounded border"
                                      />
                                      <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        className="absolute top-1 right-1 h-5 w-5 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                        onClick={() => {
                                          const newSections = [
                                            ...gallerySections,
                                          ];
                                          newSections[sectionIndex].images =
                                            newSections[
                                              sectionIndex
                                            ].images.filter(
                                              (_, i) => i !== imageIndex
                                            );
                                          setGallerySections(newSections);
                                        }}
                                      >
                                        <X className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  )
                                )}
                              </div>
                            </div>
                          )}

                        {/* Image upload area for this section */}
                        <div
                          className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer hover:border-blue-400 transition-colors"
                          onClick={() => {
                            // Handle section-specific image upload
                            const input = document.createElement("input");
                            input.type = "file";
                            input.multiple = true;
                            input.accept = "image/*";
                            input.onchange = (e) => {
                              const files = Array.from(
                                (e.target as HTMLInputElement).files || []
                              );
                              const newImages = files.map((file) => {
                                const id = Math.random()
                                  .toString(36)
                                  .substring(7);
                                return Object.assign(file, {
                                  preview: URL.createObjectURL(file),
                                  id,
                                });
                              }) as FileWithPreview[];

                              const newSections = [...gallerySections];
                              if (!newSections[sectionIndex]) {
                                newSections[sectionIndex] = {
                                  titles: [],
                                  images: [],
                                  existingImages: [],
                                };
                              }
                              newSections[sectionIndex].images = [
                                ...(newSections[sectionIndex].images || []),
                                ...newImages,
                              ];
                              setGallerySections(newSections);
                            };
                            input.click();
                          }}
                        >
                          <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                          <p className="text-sm text-gray-600">
                            Click to upload images for this section
                          </p>
                          <p className="text-xs text-gray-500">
                            PNG, JPG, GIF up to 5MB each
                          </p>
                        </div>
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

                  {gallerySectionFields.length === 0 && (
                    <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                      <ImageIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                      <p className="text-gray-500 mb-4">
                        No gallery sections yet
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          appendGallerySection({
                            titles: [""],
                            images: [],
                            image_titles: [],
                          })
                        }
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add First Section
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
              {/* Pricing Information */}
              <Card className="border-2 border-emerald-100 dark:border-emerald-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-emerald-600" />
                    Pricing Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="regular_price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Regular Price *</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="0.01"
                              step="0.01"
                              placeholder="0.00"
                              {...field}
                              value={field.value || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                const parsed = parseFloat(value);
                                field.onChange(isNaN(parsed) ? 0 : parsed);
                              }}
                              className="focus:ring-emerald-500 focus:border-emerald-500"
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
                          <FormLabel>Offer Price</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              placeholder="0.00"
                              {...field}
                              value={field.value || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                if (value === "" || value === null) {
                                  field.onChange(undefined);
                                } else {
                                  const parsed = parseFloat(value);
                                  field.onChange(
                                    isNaN(parsed) ? undefined : parsed
                                  );
                                }
                              }}
                              className="focus:ring-emerald-500 focus:border-emerald-500"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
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
                            <SelectTrigger className="focus:ring-indigo-500 focus:border-indigo-500">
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
