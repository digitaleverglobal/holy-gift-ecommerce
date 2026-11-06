"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Trash2,
  Plus,
  Package,
  Edit2,
  Save,
  X,
  Loader2,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Info,
  HelpCircle,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";
import JsBarcode from "jsbarcode";
import { MultiImageUpload } from "./MultiImageUpload";
import {
  createProductVariants,
  getProductVariants,
  deleteProductVariant,
  updateProductVariant,
  getVariantAttributes,
  updateVariantAttribute,
} from "../lib/api/productService";
import {
  CreateVariantData,
  VariantAttribute,
  ProductVariant,
  VariantAttributeData,
  UpdateVariantData,
} from "../types/products.types";
import {
  Attribute,
  AttributeItem,
} from "../../attributes/types/attribute.types";
import { getFullUrl } from "@/lib/uploadToCloud";

interface ProductVariantsManagerProps {
  productId?: string;
  attributes: Attribute[];
  attributeItems: AttributeItem[];
  onVariantsChange?: (variants: ProductVariant[]) => void;
}

interface ExistingVariantWithAttributes extends ProductVariant {
  attributes?: (VariantAttributeData & { isEditing?: boolean })[];
  isEditing?: boolean;
  newImageFiles?: File[];
}

export default function ProductVariantsManager({
  productId,
  attributes,
  attributeItems,
  onVariantsChange,
}: ProductVariantsManagerProps) {
  const [variants, setVariants] = useState<CreateVariantData[]>([]);
  const [existingVariants, setExistingVariants] = useState<
    ExistingVariantWithAttributes[]
  >([]);
  const [unitPriceDrafts, setUnitPriceDrafts] = useState<
    Record<string, string>
  >({});
  const [isLoading, setIsLoading] = useState(false);
  const [loadingVariantId, setLoadingVariantId] = useState<string | null>(null);
  const [loadingAttributes, setLoadingAttributes] = useState(false);

  // Collapsible state management
  const [expandedVariants, setExpandedVariants] = useState<Set<number>>(
    new Set([0]),
  );
  const [isExistingSectionOpen, setIsExistingSectionOpen] = useState(true);
  const [isNewSectionOpen, setIsNewSectionOpen] = useState(true);

  const toggleVariant = (index: number) => {
    setExpandedVariants((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  // Fetch existing variants if productId is provided
  useEffect(() => {
    if (productId) {
      fetchVariantsWithAttributes();
    }
  }, [productId]);

  const fetchVariantsWithAttributes = async () => {
    if (!productId) return;

    setLoadingAttributes(true);
    try {
      const response = await getProductVariants(productId);
      const variantsData = response.data.variants || [];

      // Fetch attributes for each variant
      const variantsWithAttributes = await Promise.all(
        variantsData.map(async (variant: any) => {
          try {
            // Normalize field name (API returns varient_type instead of variant_type)
            const normalizedVariant = {
              ...variant,
              variant_type: variant.variant_type || variant.varient_type,
            };

            if (normalizedVariant.variant_type === "variant") {
              const attributesResponse = await getVariantAttributes(
                variant._id,
              );
              return {
                ...normalizedVariant,
                attributes: attributesResponse.data.attributes || [],
              };
            }
            return { ...normalizedVariant, attributes: [] };
          } catch (error) {
            console.error(
              `Error fetching attributes for variant ${variant._id}:`,
              error,
            );
            // Still normalize the variant even if attribute fetching fails
            return {
              ...variant,
              variant_type: variant.variant_type || variant.varient_type,
              attributes: [],
            };
          }
        }),
      );

      setExistingVariants(variantsWithAttributes);
      onVariantsChange?.(variantsData);
    } catch (error) {
      console.error("❌ Error fetching variants:", error);
      toast.error("Failed to load variants");
    } finally {
      setLoadingAttributes(false);
    }
  };

  // Generate barcode for variant based on variant index and timestamp
  const generateVariantBarcode = (variantIndex: number) => {
    const timestamp = Date.now().toString();
    const variantPart = `VAR${(variantIndex + 1).toString().padStart(2, "0")}`;
    const randomPart = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, "0");
    const generatedBarcode = `${variantPart}${timestamp.substring(
      -6,
    )}${randomPart}`;

    return generatedBarcode;
  };

  // Generate barcode and update canvas for existing variants
  const generateBarcodeForExistingVariant = (variantId: string) => {
    const timestamp = Date.now().toString();
    const variantPart = `VAR${variantId.substring(-4).toUpperCase()}`;
    const randomPart = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, "0");
    const generatedBarcode = `${variantPart}${timestamp.substring(
      -6,
    )}${randomPart}`;

    updateExistingVariant(variantId, "barcode", generatedBarcode);
    return generatedBarcode;
  };

  const addVariant = () => {
    const newVariantIndex = variants.length;
    const generatedBarcode = generateVariantBarcode(newVariantIndex);

    setVariants([
      ...variants,
      {
        attributes: [],
        regular_price: 0,
        special_price: undefined,
        unit_price: 0,
        stock: 0,
        variant_type: "variant",
        image_url: [],
        product_unit: "piece",
        barcode: generatedBarcode,
        shipping_weight: undefined,
      },
    ]);
  };

  const removeVariant = (index: number) => {
    setVariants(variants.filter((_, i) => i !== index));
  };

  const updateVariant = (
    index: number,
    field: keyof CreateVariantData,
    value: any,
  ) => {
    const updatedVariants = [...variants];
    updatedVariants[index] = { ...updatedVariants[index], [field]: value };
    setVariants(updatedVariants);
  };

  const addAttribute = (variantIndex: number) => {
    const updatedVariants = [...variants];
    const current = updatedVariants[variantIndex];
    const usedAttributeIds = current.attributes
      .map((a) => a.attribute_id)
      .filter(Boolean);

    // pick the first attribute that is not already used in this variant
    const available = attributes.find((a) => !usedAttributeIds.includes(a._id));

    if (!available) {
      toast.error(
        "All available attributes have already been added to this variant",
      );
      return;
    }

    current.attributes.push({
      attribute_id: available._id,
      items: "",
    });
    setVariants(updatedVariants);
  };

  const updateAttribute = (
    variantIndex: number,
    attributeIndex: number,
    field: keyof VariantAttribute,
    value: string,
  ) => {
    const updatedVariants = [...variants];
    updatedVariants[variantIndex].attributes[attributeIndex] = {
      ...updatedVariants[variantIndex].attributes[attributeIndex],
      [field]: value,
    };
    setVariants(updatedVariants);
  };

  const removeAttribute = (variantIndex: number, attributeIndex: number) => {
    const updatedVariants = [...variants];
    updatedVariants[variantIndex].attributes = updatedVariants[
      variantIndex
    ].attributes.filter((_, i) => i !== attributeIndex);
    setVariants(updatedVariants);
  };

  const handleSaveVariants = async () => {
    if (!productId) {
      toast.error("Product ID is required to save variants");
      return;
    }

    if (variants.length === 0) {
      toast.error("Please add at least one variant");
      return;
    }

    // Validate variants
    for (const variant of variants) {
      if (variant.attributes.length === 0) {
        toast.error("Each variant must have at least one attribute");
        return;
      }
      if (variant.regular_price <= 0) {
        toast.error("Regular price must be greater than 0");
        return;
      }
      if (!variant.product_unit) {
        toast.error("Product unit is required for each variant");
        return;
      }
      if (
        variant.barcode &&
        variant.barcode.length > 0 &&
        !/^[A-Za-z0-9]+$/.test(variant.barcode)
      ) {
        toast.error("Barcode must contain only letters and numbers");
        return;
      }
      if (
        variant.shipping_weight &&
        (variant.shipping_weight < 0 || variant.shipping_weight > 50000)
      ) {
        toast.error("Shipping weight must be between 0 and 50,000 grams");
        return;
      }
      for (const attr of variant.attributes) {
        if (!attr.attribute_id || !attr.items) {
          toast.error("All attributes must be properly configured");
          return;
        }
      }
    }

    setIsLoading(true);
    try {
      // Check if any variant has File objects in image_url
      const hasFileUploads = variants.some((variant) =>
        variant.image_url.some((img) => img instanceof File),
      );

      if (hasFileUploads) {
        // Use FormData to send variants with images
        const formData = new FormData();
        formData.append("product_id", productId);

        variants.forEach((variant, variantIndex) => {
          // Add variant fields
          formData.append(
            `variants[${variantIndex}][regular_price]`,
            variant.regular_price.toString(),
          );
          if (variant.special_price !== undefined) {
            formData.append(
              `variants[${variantIndex}][special_price]`,
              variant.special_price.toString(),
            );
          }
          formData.append(
            `variants[${variantIndex}][stock]`,
            variant.stock.toString(),
          );
          formData.append(
            `variants[${variantIndex}][unit_price]`,
            variant.unit_price.toString(),
          );
          formData.append(
            `variants[${variantIndex}][product_unit]`,
            variant.product_unit,
          );
          if (variant.barcode) {
            formData.append(
              `variants[${variantIndex}][barcode]`,
              variant.barcode,
            );
          }
          if (variant.shipping_weight !== undefined) {
            formData.append(
              `variants[${variantIndex}][shipping_weight]`,
              variant.shipping_weight.toString(),
            );
          }
          formData.append(
            `variants[${variantIndex}][variant_type]`,
            variant.variant_type,
          );

          // Add attributes
          variant.attributes.forEach((attr, attrIndex) => {
            formData.append(
              `variants[${variantIndex}][attributes][${attrIndex}][attribute_id]`,
              attr.attribute_id,
            );
            formData.append(
              `variants[${variantIndex}][attributes][${attrIndex}][items]`,
              attr.items,
            );
          });

          // Add images (both File objects and string URLs)
          variant.image_url.forEach((img, imgIndex) => {
            if (img instanceof File) {
              formData.append(
                `variants[${variantIndex}][image_file_${imgIndex}]`,
                img,
              );
            } else {
              formData.append(
                `variants[${variantIndex}][existing_images][${imgIndex}]`,
                img,
              );
            }
          });
        });

        // Send FormData to API
        const response = await fetch("/api/admin/products/variants", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(
            errorData.error?.message || "Failed to create variants",
          );
        }

        const result = await response.json();
        toast.success(result.data.message);
      } else {
        // Use JSON for variants without file uploads
        const requestData = {
          product_id: productId,
          product_variants: variants,
        };

        const response = await createProductVariants(requestData);
        toast.success(response.data.message);
      }

      // Clear the variants form and fetch updated variants
      setVariants([]);
      await fetchVariantsWithAttributes();
    } catch (error) {
      console.error("Error creating variants:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to create variants",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const startEditVariant = (variantId: string) => {
    setExistingVariants((prev) =>
      prev.map((variant) =>
        variant._id === variantId
          ? { ...variant, isEditing: true }
          : { ...variant, isEditing: false },
      ),
    );
  };

  const cancelEditVariant = (variantId: string) => {
    setExistingVariants((prev) =>
      prev.map((variant) =>
        variant._id === variantId ? { ...variant, isEditing: false } : variant,
      ),
    );
    setUnitPriceDrafts((prev) => {
      const remaining = { ...prev };
      delete remaining[variantId];
      return remaining;
    });
  };

  const updateExistingVariant = (
    variantId: string,
    field: string,
    value: any,
  ) => {
    setExistingVariants((prev) =>
      prev.map((variant) =>
        variant._id === variantId ? { ...variant, [field]: value } : variant,
      ),
    );
  };

  const saveExistingVariant = async (
    variant: ExistingVariantWithAttributes,
  ) => {
    const unitPriceValue = Number(
      unitPriceDrafts[variant._id] ?? variant.unit_price ?? 0,
    );
    if (!Number.isFinite(unitPriceValue) || unitPriceValue < 0) {
      toast.error("Unit price must be a valid non-negative number");
      return;
    }

    setLoadingVariantId(variant._id);
    try {
      // Check if there are new image files to upload
      const hasNewImages =
        variant.newImageFiles && variant.newImageFiles.length > 0;

      if (hasNewImages) {
        // Use FormData for image uploads
        const formData = new FormData();

        // Add all variant fields
        formData.append("regular_price", variant.regular_price.toString());
        if (variant.special_price)
          formData.append("special_price", variant.special_price.toString());
        formData.append("stock", variant.stock.toString());
        formData.append("unit_price", unitPriceValue.toString());
        formData.append("product_unit", variant.product_unit);
        if (variant.barcode) formData.append("barcode", variant.barcode);
        if (variant.shipping_weight)
          formData.append(
            "shipping_weight",
            variant.shipping_weight.toString(),
          );

        // Add existing images to keep (filter out the ones that should be kept)
        const existingImages =
          variant.image_url?.filter((img: string) => typeof img === "string") ||
          [];
        formData.append("keepExistingImages", JSON.stringify(existingImages));

        // Add new image files
        variant.newImageFiles!.forEach((file: File, index: number) => {
          formData.append(`image_file_${index}`, file);
        });

        // Send FormData to API
        const response = await fetch(
          `/api/admin/products/variants/${variant._id}`,
          {
            method: "PUT",
            body: formData,
          },
        );

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(
            errorData.error?.message || "Failed to update variant",
          );
        }
      } else {
        // Use JSON for regular updates without image changes
        const updateData: UpdateVariantData = {
          regular_price: variant.regular_price,
          special_price: variant.special_price,
          stock: variant.stock,
          unit_price: unitPriceValue,
          product_unit: variant.product_unit,
          barcode: variant.barcode,
          shipping_weight: variant.shipping_weight,
          image_url: variant.image_url,
        };

        await updateProductVariant(variant._id, updateData);
      }

      toast.success("Variant updated successfully");
      setUnitPriceDrafts((prev) => {
        const remaining = { ...prev };
        delete remaining[variant._id];
        return remaining;
      });
      await fetchVariantsWithAttributes();
    } catch (error) {
      console.error("Error updating variant:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to update variant",
      );
    } finally {
      setLoadingVariantId(null);
    }
  };

  const handleDeleteVariant = async (variantId: string) => {
    try {
      await deleteProductVariant(variantId);
      toast.success("Variant deleted successfully");
      await fetchVariantsWithAttributes();
    } catch (error) {
      console.error("Error deleting variant:", error);
      toast.error("Failed to delete variant");
    }
  };

  // Attribute editing functions
  const startEditAttribute = (variantId: string, attributeId: string) => {
    setExistingVariants((prev) =>
      prev.map((variant) =>
        variant._id === variantId
          ? {
              ...variant,
              attributes: variant.attributes?.map((attr) =>
                attr._id === attributeId
                  ? { ...attr, isEditing: true }
                  : { ...attr, isEditing: false },
              ),
            }
          : variant,
      ),
    );
  };

  const cancelEditAttribute = (variantId: string, attributeId: string) => {
    setExistingVariants((prev) =>
      prev.map((variant) =>
        variant._id === variantId
          ? {
              ...variant,
              attributes: variant.attributes?.map((attr) =>
                attr._id === attributeId ? { ...attr, isEditing: false } : attr,
              ),
            }
          : variant,
      ),
    );
  };

  const updateAttributeValue = (
    variantId: string,
    attributeId: string,
    newItemId: string,
  ) => {
    setExistingVariants((prev) =>
      prev.map((variant) =>
        variant._id === variantId
          ? {
              ...variant,
              attributes: variant.attributes?.map((attr) =>
                attr._id === attributeId
                  ? {
                      ...attr,
                      attribute_item_id: {
                        ...attr.attribute_item_id,
                        _id: newItemId,
                        item_name:
                          attributeItems.find((item) => item._id === newItemId)
                            ?.item_name || attr.attribute_item_id.item_name,
                      },
                    }
                  : attr,
              ),
            }
          : variant,
      ),
    );
  };

  const saveAttributeEdit = async (variantId: string, attributeId: string) => {
    const variant = existingVariants.find((v) => v._id === variantId);
    const attribute = variant?.attributes?.find((a) => a._id === attributeId);

    if (!attribute) {
      toast.error("Attribute not found");
      return;
    }

    try {
      await updateVariantAttribute(attributeId, {
        attribute_item_id: attribute.attribute_item_id._id,
      });

      toast.success("Attribute updated successfully");
      await fetchVariantsWithAttributes();
    } catch (error) {
      console.error("Error updating attribute:", error);
      toast.error("Failed to update attribute");
    }
  };

  const getAttributeItemsForAttribute = (attributeId: string) => {
    return attributeItems.filter((item) => item.attribute_id === attributeId);
  };

  return (
    <div className="space-y-4">
      {/* Helpful Guide Section */}
      <Card className="bg-blue-50 border-blue-200 gap-2">
        <CardHeader className="pb-0">
          <CardTitle className="text-base flex items-center gap-2 text-blue-900">
            <Info className="h-5 w-5" />
            Quick Guide: Managing Product Variants
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-blue-800">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="flex gap-2">
              <span className="font-semibold min-w-[20px]">1.</span>
              <span>Click "Add Variant" below to create a new variation</span>
            </div>
            <div className="flex gap-2">
              <span className="font-semibold min-w-[20px]">2.</span>
              <span>Select attributes (e.g., Color: Red, Size: Large)</span>
            </div>
            <div className="flex gap-2">
              <span className="font-semibold min-w-[20px]">3.</span>
              <span>Set pricing, stock quantity, and product unit</span>
            </div>
            <div className="flex gap-2">
              <span className="font-semibold min-w-[20px]">4.</span>
              <span>Upload variant images (optional, up to 5 images)</span>
            </div>
          </div>
          <div className="mt-3 p-3 bg-white rounded border border-blue-200">
            <p className="text-xs font-medium mb-1">💡 Example:</p>
            <p className="text-xs">
              For a T-shirt product: Create variants like "Color: Red + Size: M"
              (Stock: 50), "Color: Blue + Size: L" (Stock: 30), etc. Each
              variant can have its own pricing and images.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Existing Variants */}
      {existingVariants.length > 0 && (
        <Collapsible
          open={isExistingSectionOpen}
          onOpenChange={setIsExistingSectionOpen}
        >
          <Card className="gap-2">
            <CollapsibleTrigger asChild>
              <CardHeader className="cursor-pointer  pb-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Package className="h-5 w-5" />
                      Existing Product Variants ({existingVariants.length})
                    </CardTitle>
                    <Badge variant="outline" className="text-xs">
                      {
                        existingVariants.filter(
                          (v) => v.variant_type === "base",
                        ).length
                      }{" "}
                      Base •{" "}
                      {
                        existingVariants.filter(
                          (v) => v.variant_type === "variant",
                        ).length
                      }{" "}
                      Variants
                    </Badge>
                  </div>
                  {isExistingSectionOpen ? (
                    <ChevronUp className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="space-y-3 pt-0">
                {existingVariants.map((variant) => (
                  <Card
                    key={variant._id}
                    className={`transition-all gap-0 duration-200 ${
                      variant.isEditing
                        ? "border-primary shadow-md"
                        : "border-border hover:shadow-sm"
                    }`}
                  >
                    <CardHeader className="pb-1">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center gap-3">
                            <Badge
                              variant="outline"
                              className="font-mono text-xs"
                            >
                              {variant.SKU}
                            </Badge>
                            <Badge
                              variant={
                                variant.variant_type === "base"
                                  ? "default"
                                  : "secondary"
                              }
                              className="capitalize"
                            >
                              {variant.variant_type}
                            </Badge>
                          </div>
                          {variant.isEditing && (
                            <p className="text-sm text-muted-foreground">
                              Currently editing • Click save to apply changes
                            </p>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-2">
                          <>
                            {variant.isEditing ? (
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="default"
                                  size="sm"
                                  onClick={() => saveExistingVariant(variant)}
                                  disabled={loadingVariantId === variant._id}
                                  className="min-w-[80px]"
                                >
                                  {loadingVariantId === variant._id ? (
                                    <>
                                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                      Saving
                                    </>
                                  ) : (
                                    <>
                                      <Save className="h-4 w-4 mr-2" />
                                      Save
                                    </>
                                  )}
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => cancelEditVariant(variant._id)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => startEditVariant(variant._id)}
                                >
                                  <Edit2 className="h-4 w-4 mr-2" />
                                  Edit
                                </Button>
                                {variant.variant_type !== "base" && (
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() =>
                                      handleDeleteVariant(variant._id)
                                    }
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            )}
                          </>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      {/* Pricing Information */}
                      <div className="space-y-3">
                        <div>
                          <Label className="text-base font-medium flex items-center gap-1">
                            💰 Pricing & Stock
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <HelpCircle className="h-3 w-3 text-muted-foreground" />
                                </TooltipTrigger>
                                <TooltipContent className="max-w-xs">
                                  <p className="text-xs">
                                    Set the price and available stock for this
                                    variant. Special price is optional and will
                                    be shown as a discounted price.
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </Label>
                          <p className="text-sm text-muted-foreground">
                            Product pricing and inventory information
                          </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">
                              Regular Price
                            </Label>
                            {variant.isEditing ? (
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={variant.regular_price}
                                onChange={(e) =>
                                  updateExistingVariant(
                                    variant._id,
                                    "regular_price",
                                    parseFloat(e.target.value) || 0,
                                  )
                                }
                                placeholder="0.00"
                                className="font-mono"
                              />
                            ) : (
                              <div className="p-3 bg-muted/30 rounded-md">
                                <span className="text-lg font-semibold text-green-600">
                                  ৳{Number(variant.regular_price).toFixed(2)}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="space-y-2">
                            <Label className="text-sm font-medium">
                              Special Price
                            </Label>
                            {variant.isEditing ? (
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={
                                  variant.special_price
                                    ? variant.special_price
                                    : ""
                                }
                                onChange={(e) =>
                                  updateExistingVariant(
                                    variant._id,
                                    "special_price",
                                    e.target.value
                                      ? parseFloat(e.target.value)
                                      : undefined,
                                  )
                                }
                                placeholder="Optional"
                                className="font-mono"
                              />
                            ) : (
                              <div className="p-3 bg-muted/30 rounded-md">
                                {variant.special_price ? (
                                  <span className="text-lg font-semibold text-orange-600">
                                    ৳{Number(variant.special_price).toFixed(2)}
                                  </span>
                                ) : (
                                  <span className="text-sm text-muted-foreground">
                                    No special pricing
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="space-y-2">
                            <Label className="text-sm font-medium">
                              Stock Quantity
                            </Label>
                            {variant.isEditing ? (
                              <Input
                                type="number"
                                min="0"
                                value={variant.stock}
                                onChange={(e) =>
                                  updateExistingVariant(
                                    variant._id,
                                    "stock",
                                    e.target.value
                                      ? parseInt(e.target.value, 10)
                                      : 0,
                                  )
                                }
                                placeholder="0"
                              />
                            ) : (
                              <div className="p-3 bg-muted/30 rounded-md">
                                <span className="text-lg font-semibold">
                                  {variant.stock}
                                </span>
                                <span className="text-sm text-muted-foreground ml-2">
                                  units
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <Separator />

                      {/* Product Details */}
                      <div className="space-y-3">
                        <div>
                          <Label className="text-base font-medium flex items-center gap-1">
                            📦 Product Details
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <HelpCircle className="h-3 w-3 text-muted-foreground" />
                                </TooltipTrigger>
                                <TooltipContent className="max-w-xs">
                                  <p className="text-xs">
                                    Additional product specifications. Barcode
                                    is auto-generated and can be regenerated if
                                    needed.
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </Label>
                          <p className="text-sm text-muted-foreground">
                            Additional product specifications and information
                          </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">
                              Unit Price
                            </Label>
                            {variant.isEditing ? (
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={
                                  unitPriceDrafts[variant._id] ??
                                  String(variant.unit_price ?? "")
                                }
                                onChange={(e) =>
                                  setUnitPriceDrafts((prev) => ({
                                    ...prev,
                                    [variant._id]: e.target.value,
                                  }))
                                }
                                placeholder="0.00"
                                className="font-mono"
                              />
                            ) : (
                              <div className="p-3 bg-muted/30 rounded-md">
                                <span className="text-sm font-medium">
                                  ৳
                                  {variant.unit_price
                                    ? Number(variant.unit_price).toFixed(2)
                                    : "0.00"}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="space-y-2">
                            <Label className="text-sm font-medium">
                              Product Unit
                            </Label>
                            {variant.isEditing ? (
                              <Select
                                value={variant.product_unit || "piece"}
                                onValueChange={(value) =>
                                  updateExistingVariant(
                                    variant._id,
                                    "product_unit",
                                    value,
                                  )
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select unit" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="kg">
                                    Kilogram (kg)
                                  </SelectItem>
                                  <SelectItem value="gram">Gram (g)</SelectItem>
                                  <SelectItem value="liter">
                                    Liter (L)
                                  </SelectItem>
                                  <SelectItem value="ml">
                                    Milliliter (ml)
                                  </SelectItem>
                                  <SelectItem value="piece">Piece</SelectItem>
                                  <SelectItem value="box">Box</SelectItem>
                                  <SelectItem value="pack">Pack</SelectItem>
                                  <SelectItem value="meter">
                                    Meter (m)
                                  </SelectItem>
                                  <SelectItem value="cm">
                                    Centimeter (cm)
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              <div className="p-3 bg-muted/30 rounded-md">
                                <span className="text-sm font-medium capitalize">
                                  {variant.product_unit || "piece"}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="space-y-2">
                            <Label className="text-sm font-medium flex items-center gap-2">
                              <BarChart3 className="h-4 w-4" />
                              Barcode
                            </Label>
                            <div className="space-y-3">
                              <div className="flex gap-2">
                                <Input
                                  type="text"
                                  value={variant.barcode || ""}
                                  readOnly={!variant.isEditing}
                                  placeholder={
                                    variant.isEditing
                                      ? "Enter barcode or generate one"
                                      : "Auto-generated barcode"
                                  }
                                  className={`font-mono ${
                                    variant.isEditing
                                      ? "bg-background"
                                      : "bg-muted/50"
                                  }`}
                                  onChange={
                                    variant.isEditing
                                      ? (e) =>
                                          updateExistingVariant(
                                            variant._id,
                                            "barcode",
                                            e.target.value,
                                          )
                                      : undefined
                                  }
                                />
                                {variant.isEditing && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      generateBarcodeForExistingVariant(
                                        variant._id,
                                      )
                                    }
                                    className="whitespace-nowrap"
                                  >
                                    Generate
                                  </Button>
                                )}
                              </div>
                              {variant.barcode && (
                                <div className="p-2 bg-white rounded border">
                                  <canvas
                                    ref={(el) => {
                                      if (el && variant.barcode) {
                                        try {
                                          JsBarcode(el, variant.barcode, {
                                            format: "CODE128",
                                            width: 1.5,
                                            height: 40,
                                            displayValue: true,
                                            fontSize: 10,
                                            textMargin: 2,
                                            background: "#ffffff",
                                            lineColor: "#000000",
                                          });
                                        } catch (error) {
                                          console.error(
                                            "Error generating barcode:",
                                            error,
                                          );
                                        }
                                      }
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="space-y-2">
                            <Label className="text-sm font-medium">
                              Shipping Weight
                            </Label>
                            {variant.isEditing ? (
                              <Input
                                type="number"
                                step="0.1"
                                min="0"
                                max="50000"
                                value={variant.shipping_weight || ""}
                                onChange={(e) =>
                                  updateExistingVariant(
                                    variant._id,
                                    "shipping_weight",
                                    e.target.value
                                      ? parseFloat(e.target.value)
                                      : undefined,
                                  )
                                }
                                placeholder="Weight in grams"
                              />
                            ) : (
                              <div className="p-3 bg-muted/30 rounded-md">
                                <span className="text-sm font-medium">
                                  {variant.shipping_weight
                                    ? `${variant.shipping_weight}g`
                                    : "Not set"}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Variant Images */}
                      {(variant.isEditing ||
                        (variant.image_url &&
                          variant.image_url.length > 0)) && (
                        <>
                          <Separator />
                          <div className="space-y-3">
                            <div>
                              <Label className="text-base font-medium flex items-center gap-1">
                                Variant Images
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <HelpCircle className="h-3 w-3 text-muted-foreground cursor-help" />
                                    </TooltipTrigger>
                                    <TooltipContent className="max-w-xs">
                                      <p className="text-xs">
                                        Upload product images showing this
                                        variant from different angles.
                                        Recommended: 800x800px
                                      </p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </Label>
                              <p className="text-sm text-muted-foreground">
                                Images specific to this product variant
                              </p>
                            </div>

                            {variant.isEditing ? (
                              <div className="space-y-4">
                                {/* Existing Images */}
                                {variant.image_url &&
                                  variant.image_url.length > 0 && (
                                    <div>
                                      <h4 className="text-sm font-medium mb-2">
                                        Current Images
                                      </h4>
                                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                                        {variant.image_url.map(
                                          (image: string, index: number) => (
                                            <div
                                              key={index}
                                              className="relative group rounded-lg overflow-hidden border bg-muted/30"
                                            >
                                              <div className="aspect-square">
                                                <img
                                                  src={
                                                    getFullUrl(image) ||
                                                    "/placeholder.svg"
                                                  }
                                                  alt={`Existing image ${
                                                    index + 1
                                                  }`}
                                                  className="w-full h-full object-cover"
                                                />
                                              </div>
                                              <Button
                                                type="button"
                                                size="sm"
                                                variant="destructive"
                                                className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                                onClick={() => {
                                                  const newImages =
                                                    variant.image_url?.filter(
                                                      (_: string, i: number) =>
                                                        i !== index,
                                                    ) || [];
                                                  updateExistingVariant(
                                                    variant._id,
                                                    "image_url",
                                                    newImages,
                                                  );
                                                }}
                                              >
                                                <X className="h-3 w-3" />
                                              </Button>
                                              {index === 0 && (
                                                <Badge
                                                  variant="default"
                                                  className="absolute bottom-1 left-1 text-xs"
                                                >
                                                  Main
                                                </Badge>
                                              )}
                                            </div>
                                          ),
                                        )}
                                      </div>
                                    </div>
                                  )}

                                {/* New Images Preview */}
                                {variant.newImageFiles &&
                                  variant.newImageFiles.length > 0 && (
                                    <div>
                                      <h4 className="text-sm font-medium mb-2">
                                        New Images
                                      </h4>
                                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                                        {variant.newImageFiles.map(
                                          (file: File, index: number) => (
                                            <div
                                              key={index}
                                              className="relative group rounded-lg overflow-hidden border bg-muted/30"
                                            >
                                              <div className="aspect-square">
                                                <img
                                                  src={URL.createObjectURL(
                                                    file,
                                                  )}
                                                  alt={`New image ${index + 1}`}
                                                  className="w-full h-full object-cover"
                                                />
                                              </div>
                                              <Button
                                                type="button"
                                                size="sm"
                                                variant="destructive"
                                                className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                                onClick={() => {
                                                  const newFiles =
                                                    variant.newImageFiles?.filter(
                                                      (_: File, i: number) =>
                                                        i !== index,
                                                    ) || [];
                                                  updateExistingVariant(
                                                    variant._id,
                                                    "newImageFiles",
                                                    newFiles,
                                                  );
                                                }}
                                              >
                                                <X className="h-3 w-3" />
                                              </Button>
                                            </div>
                                          ),
                                        )}
                                      </div>
                                    </div>
                                  )}

                                {/* Upload Button */}
                                <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-4">
                                  <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    className="hidden"
                                    id={`variant-image-upload-${variant._id}`}
                                    onChange={(e) => {
                                      const files = Array.from(
                                        e.target.files || [],
                                      );
                                      if (files.length > 0) {
                                        const currentFiles =
                                          variant.newImageFiles || [];
                                        const totalImages =
                                          (variant.image_url?.length || 0) +
                                          currentFiles.length +
                                          files.length;
                                        if (totalImages > 30) {
                                          toast.error(
                                            "Maximum 30 images allowed per variant",
                                          );
                                          return;
                                        }
                                        updateExistingVariant(
                                          variant._id,
                                          "newImageFiles",
                                          [...currentFiles, ...files],
                                        );
                                      }
                                      e.target.value = "";
                                    }}
                                  />
                                  <label
                                    htmlFor={`variant-image-upload-${variant._id}`}
                                    className="flex flex-col items-center justify-center cursor-pointer"
                                  >
                                    <Plus className="h-8 w-8 text-muted-foreground mb-2" />
                                    <span className="text-sm text-muted-foreground">
                                      Click to upload images (max 30)
                                    </span>
                                    <span className="text-xs text-muted-foreground mt-1">
                                      {(variant.image_url?.length || 0) +
                                        (variant.newImageFiles?.length ||
                                          0)}{" "}
                                      / 30 images
                                    </span>
                                  </label>
                                </div>
                              </div>
                            ) : (
                              variant.image_url &&
                              variant.image_url.length > 0 && (
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                                  {variant.image_url.map((image, index) => (
                                    <div
                                      key={index}
                                      className="relative group rounded-lg overflow-hidden border bg-muted/30"
                                    >
                                      <div className="aspect-square">
                                        <img
                                          src={
                                            getFullUrl(image) ||
                                            "/placeholder.svg"
                                          }
                                          alt={`Variant image ${index + 1}`}
                                          className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                        />
                                      </div>
                                      {index === 0 && (
                                        <Badge
                                          variant="default"
                                          className="absolute top-2 left-2 text-xs"
                                        >
                                          Main
                                        </Badge>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )
                            )}
                          </div>
                        </>
                      )}

                      <Separator />
                      <div className="space-y-3">
                        <div>
                          <Label className="text-base font-medium flex items-center gap-1">
                            🏷️ Attributes
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <HelpCircle className="h-3 w-3 text-muted-foreground" />
                                </TooltipTrigger>
                                <TooltipContent className="max-w-xs">
                                  <p className="text-xs">
                                    Characteristics that define this variant,
                                    such as Color, Size, Material, etc.
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </Label>
                          <p className="text-sm text-muted-foreground">
                            Characteristics that define this variant
                          </p>
                        </div>

                        {loadingAttributes ? (
                          <div className="flex items-center justify-center py-8">
                            <div className="flex items-center gap-3">
                              <Loader2 className="h-5 w-5 animate-spin" />
                              <p className="text-sm text-muted-foreground">
                                Loading attributes...
                              </p>
                            </div>
                          </div>
                        ) : variant.attributes &&
                          variant.attributes.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {variant.attributes.map((attr) => (
                              <Card key={attr._id} className="p-4 bg-muted/30">
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <Label className="text-sm font-medium">
                                      {attr.attribute_id.attribute_name}
                                    </Label>
                                    {variant.variant_type !== "base" && (
                                      <div className="flex items-center gap-1">
                                        {attr.isEditing ? (
                                          <>
                                            <Button
                                              variant="outline"
                                              size="sm"
                                              onClick={() =>
                                                saveAttributeEdit(
                                                  variant._id,
                                                  attr._id,
                                                )
                                              }
                                            >
                                              <Save className="h-3 w-3" />
                                            </Button>
                                            <Button
                                              variant="outline"
                                              size="sm"
                                              onClick={() =>
                                                cancelEditAttribute(
                                                  variant._id,
                                                  attr._id,
                                                )
                                              }
                                            >
                                              <X className="h-3 w-3" />
                                            </Button>
                                          </>
                                        ) : (
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                              startEditAttribute(
                                                variant._id,
                                                attr._id,
                                              )
                                            }
                                          >
                                            <Edit2 className="h-3 w-3" />
                                          </Button>
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  {attr.isEditing ? (
                                    <Select
                                      value={attr.attribute_item_id._id}
                                      onValueChange={(value) =>
                                        updateAttributeValue(
                                          variant._id,
                                          attr._id,
                                          value,
                                        )
                                      }
                                    >
                                      <SelectTrigger className="w-full">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {getAttributeItemsForAttribute(
                                          attr.attribute_id._id,
                                        ).map((item) => (
                                          <SelectItem
                                            key={item._id}
                                            value={item._id}
                                          >
                                            {item.item_name}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  ) : (
                                    <Badge
                                      variant="secondary"
                                      className="w-fit"
                                    >
                                      {attr.attribute_item_id.item_name}
                                    </Badge>
                                  )}
                                </div>
                              </Card>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-6 border-2 border-dashed rounded-lg">
                            <Package className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
                            <p className="text-sm text-muted-foreground">
                              {variant.variant_type === "base"
                                ? "Base variant has no specific attributes"
                                : "No attributes found for this variant"}
                            </p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      )}

      {/* Add New Variants */}
      <Collapsible open={isNewSectionOpen} onOpenChange={setIsNewSectionOpen}>
        <Card className="gap-2 bg-gradient-to-bl from-amber-100 to-white">
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer pb-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Plus className="h-5 w-5" />
                    Add New Product Variants
                    {variants.length > 0 && (
                      <Badge variant="secondary" className="text-xs">
                        {variants.length} pending
                      </Badge>
                    )}
                  </CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    onClick={(e) => {
                      e.stopPropagation();
                      addVariant();
                    }}
                    variant="outline"
                    size="sm"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Variant
                  </Button>
                  {isNewSectionOpen ? (
                    <ChevronUp className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
              </div>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="space-y-4 pt-0">
              {variants.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-muted-foreground mb-4">
                    <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p className="text-lg font-medium">No variants added yet</p>
                    <p className="text-sm">
                      Click "Add Variant" to create your first product variant
                    </p>
                  </div>
                </div>
              ) : (
                variants.map((variant, variantIndex) => (
                  <Collapsible
                    key={variantIndex}
                    open={expandedVariants.has(variantIndex)}
                    onOpenChange={() => toggleVariant(variantIndex)}
                  >
                    <Card className="border-2 gap-2 border-dashed ">
                      <CollapsibleTrigger asChild>
                        <CardHeader className="pb-0 cursor-pointer hover:bg-accent/50 transition-colors">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <CardTitle className="text-base">
                                🗂️ Variant {variantIndex + 1}
                              </CardTitle>
                              {variant.attributes.length > 0 && (
                                <div className="flex gap-1">
                                  {variant.attributes.map((attr, idx) => {
                                    const attrName = attributes.find(
                                      (a) => a._id === attr.attribute_id,
                                    )?.attribute_name;
                                    const itemName = attributeItems.find(
                                      (i) => i._id === attr.items,
                                    )?.item_name;
                                    return attrName && itemName ? (
                                      <Badge
                                        key={idx}
                                        variant="secondary"
                                        className="text-xs"
                                      >
                                        {attrName}: {itemName}
                                      </Badge>
                                    ) : null;
                                  })}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeVariant(variantIndex);
                                }}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                              {expandedVariants.has(variantIndex) ? (
                                <ChevronUp className="h-4 w-4 text-muted-foreground" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-muted-foreground" />
                              )}
                            </div>
                          </div>
                        </CardHeader>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <CardContent className="space-y-4 pt-0">
                          {/* Attributes Section */}
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <div>
                                <Label className="text-base font-medium flex items-center gap-1">
                                  🏷️ Attributes
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <HelpCircle className="h-3 w-3 text-muted-foreground" />
                                      </TooltipTrigger>
                                      <TooltipContent className="max-w-xs">
                                        <p className="text-xs">
                                          Define characteristics that make this
                                          variant unique, such as Color, Size,
                                          Material, etc.
                                        </p>
                                      </TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                </Label>
                                <p className="text-sm text-muted-foreground">
                                  Define the characteristics that make this
                                  variant unique
                                </p>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => addAttribute(variantIndex)}
                              >
                                <Plus className="h-4 w-4 mr-2" />
                                Add Attribute
                              </Button>
                            </div>

                            {variant.attributes.length === 0 ? (
                              <div className="text-center py-6 border-2 border-dashed rounded-lg">
                                <p className="text-sm text-muted-foreground">
                                  No attributes added. Click "Add Attribute" to
                                  define variant characteristics.
                                </p>
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                {variant.attributes.map(
                                  (attribute, attributeIndex) => (
                                    <div
                                      key={attributeIndex}
                                      className="flex flex-col sm:flex-row gap-5 p-3 border rounded-lg bg-muted/20"
                                    >
                                      <div className="flex-1 space-y-1.5">
                                        <Label className="text-sm font-medium">
                                          Attribute Type
                                        </Label>
                                        <Select
                                          value={attribute.attribute_id}
                                          onValueChange={(value) =>
                                            updateAttribute(
                                              variantIndex,
                                              attributeIndex,
                                              "attribute_id",
                                              value,
                                            )
                                          }
                                        >
                                          <SelectTrigger className="w-full">
                                            <SelectValue placeholder="🔖 Select attribute" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            {attributes.map((attr) => {
                                              const isUsed =
                                                variant.attributes.some(
                                                  (a) =>
                                                    a.attribute_id === attr._id,
                                                );
                                              return (
                                                <SelectItem
                                                  key={attr._id}
                                                  value={attr._id}
                                                  disabled={isUsed}
                                                >
                                                  {attr.attribute_name}
                                                  {isUsed ? " (Added)" : ""}
                                                </SelectItem>
                                              );
                                            })}
                                          </SelectContent>
                                        </Select>
                                      </div>

                                      <div className="flex-1 space-y-1.5">
                                        <Label className="text-sm font-medium">
                                          Attribute Value
                                        </Label>
                                        <Select
                                          value={attribute.items}
                                          onValueChange={(value) =>
                                            updateAttribute(
                                              variantIndex,
                                              attributeIndex,
                                              "items",
                                              value,
                                            )
                                          }
                                          disabled={!attribute.attribute_id}
                                        >
                                          <SelectTrigger className="w-full">
                                            <SelectValue placeholder="✨ Select value" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            {getAttributeItemsForAttribute(
                                              attribute.attribute_id,
                                            ).map((item) => (
                                              <SelectItem
                                                key={item._id}
                                                value={item._id}
                                              >
                                                {item.item_name}
                                              </SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                      </div>

                                      <div className="flex items-end">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() =>
                                            removeAttribute(
                                              variantIndex,
                                              attributeIndex,
                                            )
                                          }
                                          className="w-full sm:w-auto text-destructive hover:text-destructive hover:bg-destructive/10"
                                        >
                                          <Trash2 className="h-4 w-4 sm:mr-0 mr-2" />
                                          <span className="sm:hidden">
                                            Remove
                                          </span>
                                        </Button>
                                      </div>
                                    </div>
                                  ),
                                )}
                              </div>
                            )}
                          </div>

                          <Separator />

                          {/* Pricing Section */}
                          <div className="space-y-3">
                            <div>
                              <Label className="text-base font-medium flex items-center gap-1">
                                💰 Pricing & Stock
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <HelpCircle className="h-3 w-3 text-muted-foreground" />
                                    </TooltipTrigger>
                                    <TooltipContent className="max-w-xs">
                                      <p className="text-xs">
                                        Example: Regular Price: 1500৳, Special
                                        Price: 1200৳, Stock: 100 units
                                      </p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </Label>
                              <p className="text-sm text-muted-foreground">
                                Set the pricing and stock information for this
                                variant
                              </p>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                              <div className="space-y-2">
                                <Label className="text-sm">
                                  Regular Price (৳)
                                </Label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={variant.regular_price}
                                  onChange={(e) =>
                                    updateVariant(
                                      variantIndex,
                                      "regular_price",
                                      parseFloat(e.target.value) || 0,
                                    )
                                  }
                                  placeholder="0.00"
                                />
                              </div>

                              <div className="space-y-2">
                                <Label className="text-sm">
                                  Special Price (৳)
                                </Label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={
                                    variant.special_price
                                      ? variant.special_price
                                      : ""
                                  }
                                  onChange={(e) =>
                                    updateVariant(
                                      variantIndex,
                                      "special_price",
                                      e.target.value
                                        ? parseFloat(e.target.value)
                                        : undefined,
                                    )
                                  }
                                  placeholder="Optional"
                                />
                              </div>

                              <div className="space-y-2">
                                <Label className="text-sm">
                                  Unit Price (৳)
                                </Label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={variant.unit_price}
                                  onChange={(e) =>
                                    updateVariant(
                                      variantIndex,
                                      "unit_price",
                                      parseFloat(e.target.value) || 0,
                                    )
                                  }
                                  placeholder="0.00"
                                />
                              </div>

                              <div className="space-y-2">
                                <Label className="text-sm">
                                  Stock Quantity
                                </Label>
                                <Input
                                  type="number"
                                  min="0"
                                  value={variant.stock}
                                  onChange={(e) =>
                                    updateVariant(
                                      variantIndex,
                                      "stock",
                                      e.target.value
                                        ? parseInt(e.target.value, 10)
                                        : 0,
                                    )
                                  }
                                  placeholder="0"
                                />
                              </div>
                            </div>
                          </div>

                          <Separator />

                          {/* Product Details Section */}
                          <div className="space-y-3">
                            <div>
                              <Label className="text-base font-medium flex items-center gap-1">
                                📦 Product Details
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <HelpCircle className="h-3 w-3 text-muted-foreground" />
                                    </TooltipTrigger>
                                    <TooltipContent className="max-w-xs">
                                      <p className="text-xs">
                                        Barcode is auto-generated but can be
                                        regenerated. Shipping weight helps
                                        calculate delivery costs.
                                      </p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </Label>
                              <p className="text-sm text-muted-foreground">
                                Additional product information and
                                specifications
                              </p>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                              <div className="space-y-2">
                                <Label className="text-sm">Product Unit</Label>
                                <Select
                                  value={variant.product_unit}
                                  onValueChange={(value) =>
                                    updateVariant(
                                      variantIndex,
                                      "product_unit",
                                      value,
                                    )
                                  }
                                >
                                  <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select unit" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="kg">
                                      Kilogram (kg)
                                    </SelectItem>
                                    <SelectItem value="gram">
                                      Gram (g)
                                    </SelectItem>
                                    <SelectItem value="liter">
                                      Liter (L)
                                    </SelectItem>
                                    <SelectItem value="ml">
                                      Milliliter (ml)
                                    </SelectItem>
                                    <SelectItem value="piece">Piece</SelectItem>
                                    <SelectItem value="box">Box</SelectItem>
                                    <SelectItem value="pack">Pack</SelectItem>
                                    <SelectItem value="meter">
                                      Meter (m)
                                    </SelectItem>
                                    <SelectItem value="cm">
                                      Centimeter (cm)
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>

                              <div className="space-y-2">
                                <Label className="text-sm flex items-center gap-2">
                                  <BarChart3 className="h-4 w-4" />
                                  Barcode
                                </Label>
                                <div className="space-y-3">
                                  <div className="flex gap-2">
                                    <Input
                                      type="text"
                                      value={variant.barcode || ""}
                                      readOnly
                                      placeholder="Auto-generated barcode"
                                      className="font-mono bg-muted/50"
                                    />
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        const newBarcode =
                                          generateVariantBarcode(variantIndex);
                                        updateVariant(
                                          variantIndex,
                                          "barcode",
                                          newBarcode,
                                        );
                                      }}
                                      className="whitespace-nowrap"
                                    >
                                      Regenerate
                                    </Button>
                                  </div>
                                  {variant.barcode && (
                                    <div className="p-2 bg-white rounded border">
                                      <canvas
                                        ref={(el) => {
                                          if (el && variant.barcode) {
                                            try {
                                              JsBarcode(el, variant.barcode, {
                                                format: "CODE128",
                                                width: 1.5,
                                                height: 40,
                                                displayValue: true,
                                                fontSize: 10,
                                                textMargin: 2,
                                                background: "#ffffff",
                                                lineColor: "#000000",
                                              });
                                            } catch (error) {
                                              console.error(
                                                "Error generating barcode:",
                                                error,
                                              );
                                            }
                                          }
                                        }}
                                      />
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="space-y-2">
                                <Label className="text-sm">
                                  Shipping Weight (g)
                                </Label>
                                <Input
                                  type="number"
                                  step="0.1"
                                  min="0"
                                  max="50000"
                                  value={variant.shipping_weight || ""}
                                  onChange={(e) =>
                                    updateVariant(
                                      variantIndex,
                                      "shipping_weight",
                                      e.target.value
                                        ? parseFloat(e.target.value)
                                        : undefined,
                                    )
                                  }
                                  placeholder="Weight in grams (optional)"
                                />
                              </div>
                            </div>
                          </div>

                          <Separator />

                          {/* Images Section */}
                          <div className="space-y-3">
                            <div>
                              <Label className="text-base font-medium flex items-center gap-1">
                                Variant Images
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <HelpCircle className="h-3 w-3 text-muted-foreground cursor-help" />
                                    </TooltipTrigger>
                                    <TooltipContent className="max-w-xs">
                                      <p className="text-xs">
                                        Upload up to 30 high-quality images.
                                        First image is the main display.
                                        Recommended: 800x800px
                                      </p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </Label>
                              <p className="text-sm text-muted-foreground">
                                Upload up to 30 images specific to this variant
                              </p>
                            </div>
                            <MultiImageUpload
                              images={variant.image_url || []}
                              onChange={(images) =>
                                updateVariant(variantIndex, "image_url", images)
                              }
                              maxImages={30}
                              id={`variant-image-upload-${variantIndex}`}
                            />
                          </div>
                        </CardContent>
                      </CollapsibleContent>
                    </Card>
                  </Collapsible>
                ))
              )}

              {variants.length > 0 && (
                <>
                  <Separator />
                  <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center pt-4">
                    <div className="text-sm text-muted-foreground">
                      {variants.length} variant
                      {variants.length !== 1 ? "s" : ""} ready to save
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => setVariants([])}
                        disabled={isLoading}
                      >
                        Clear All
                      </Button>
                      <Button
                        onClick={handleSaveVariants}
                        disabled={isLoading || !productId}
                        className="min-w-[120px]"
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="mr-2 h-4 w-4" />
                            Save Variants
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </div>
  );
}
