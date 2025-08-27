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
import { Trash2, Plus, Package, Edit2, Save, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  CreateVariantData,
  VariantAttribute,
  createProductVariants,
  getProductVariants,
  ProductVariant,
  deleteProductVariant,
  updateProductVariant,
  getVariantAttributes,
  VariantAttributeData,
  updateVariantAttribute,
} from "../lib/api/productService";
import {
  Attribute,
  AttributeItem,
} from "../../attributes/types/attribute.types";
import {
  getAttributeItems,
  getAttributes,
} from "../../attributes/lib/api/getAttributeServer";

interface ProductVariantsManagerProps {
  productId?: string;
  onVariantsChange?: (variants: ProductVariant[]) => void;
}

interface ExistingVariantWithAttributes extends ProductVariant {
  attributes?: (VariantAttributeData & { isEditing?: boolean })[];
  isEditing?: boolean;
}

export default function ProductVariantsManager({
  productId,
  onVariantsChange,
}: ProductVariantsManagerProps) {
  const [variants, setVariants] = useState<CreateVariantData[]>([]);
  const [existingVariants, setExistingVariants] = useState<
    ExistingVariantWithAttributes[]
  >([]);
  const [attributes, setAttributes] = useState<Attribute[]>([]);
  const [attributeItems, setAttributeItems] = useState<AttributeItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingVariantId, setLoadingVariantId] = useState<string | null>(null);
  const [loadingAttributes, setLoadingAttributes] = useState(false);

  // Fetch attributes and attribute items
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [attributesResponse, itemsResponse] = await Promise.all([
          getAttributes(),
          getAttributeItems(),
        ]);
        setAttributes(attributesResponse.data.attributes || []);
        setAttributeItems(itemsResponse.data.attributes || []);
      } catch (error) {
        console.error("Error fetching attributes:", error);
        toast.error("Failed to load attributes");
      }
    };
    fetchData();
  }, []);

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
        variantsData.map(async (variant) => {
          try {
            if (variant.variant_type === "variant") {
              const attributesResponse = await getVariantAttributes(
                variant._id
              );
              return {
                ...variant,
                attributes: attributesResponse.data.attributes || [],
              };
            }
            return { ...variant, attributes: [] };
          } catch (error) {
            console.error(
              `Error fetching attributes for variant ${variant._id}:`,
              error
            );
            return { ...variant, attributes: [] };
          }
        })
      );

      setExistingVariants(variantsWithAttributes);
      onVariantsChange?.(variantsData);
    } catch (error) {
      console.error("Error fetching variants:", error);
      toast.error("Failed to load variants");
    } finally {
      setLoadingAttributes(false);
    }
  };

  const addVariant = () => {
    setVariants([
      ...variants,
      {
        attributes: [],
        regular_price: 0,
        special_price: undefined,
        stock: "0",
        variant_type: "variant",
      },
    ]);
  };

  const removeVariant = (index: number) => {
    setVariants(variants.filter((_, i) => i !== index));
  };

  const updateVariant = (
    index: number,
    field: keyof CreateVariantData,
    value: any
  ) => {
    const updatedVariants = [...variants];
    updatedVariants[index] = { ...updatedVariants[index], [field]: value };
    setVariants(updatedVariants);
  };

  const addAttribute = (variantIndex: number) => {
    const updatedVariants = [...variants];
    updatedVariants[variantIndex].attributes.push({
      attribute_id: "",
      items: "",
    });
    setVariants(updatedVariants);
  };

  const updateAttribute = (
    variantIndex: number,
    attributeIndex: number,
    field: keyof VariantAttribute,
    value: string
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
      for (const attr of variant.attributes) {
        if (!attr.attribute_id || !attr.items) {
          toast.error("All attributes must be properly configured");
          return;
        }
      }
    }

    setIsLoading(true);
    try {
      const response = await createProductVariants({
        product_id: productId,
        product_variants: variants,
      });

      toast.success(response.data.message);

      // Clear the variants form and fetch updated variants
      setVariants([]);
      await fetchVariantsWithAttributes();
    } catch (error) {
      console.error("Error creating variants:", error);
      toast.error("Failed to create variants");
    } finally {
      setIsLoading(false);
    }
  };

  const startEditVariant = (variantId: string) => {
    setExistingVariants((prev) =>
      prev.map((variant) =>
        variant._id === variantId
          ? { ...variant, isEditing: true }
          : { ...variant, isEditing: false }
      )
    );
  };

  const cancelEditVariant = (variantId: string) => {
    setExistingVariants((prev) =>
      prev.map((variant) =>
        variant._id === variantId ? { ...variant, isEditing: false } : variant
      )
    );
  };

  const updateExistingVariant = (
    variantId: string,
    field: string,
    value: any
  ) => {
    setExistingVariants((prev) =>
      prev.map((variant) =>
        variant._id === variantId ? { ...variant, [field]: value } : variant
      )
    );
  };

  const saveExistingVariant = async (
    variant: ExistingVariantWithAttributes
  ) => {
    if (variant.variant_type === "base") {
      toast.error("Base variant cannot be edited");
      return;
    }

    setLoadingVariantId(variant._id);
    try {
      await updateProductVariant(variant._id, {
        regular_price: variant.regular_price,
        special_price: variant.special_price,
        stock: variant.stock,
      });

      toast.success("Variant updated successfully");
      await fetchVariantsWithAttributes();
    } catch (error) {
      console.error("Error updating variant:", error);
      toast.error("Failed to update variant");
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
                  : { ...attr, isEditing: false }
              ),
            }
          : variant
      )
    );
  };

  const cancelEditAttribute = (variantId: string, attributeId: string) => {
    setExistingVariants((prev) =>
      prev.map((variant) =>
        variant._id === variantId
          ? {
              ...variant,
              attributes: variant.attributes?.map((attr) =>
                attr._id === attributeId ? { ...attr, isEditing: false } : attr
              ),
            }
          : variant
      )
    );
  };

  const updateAttributeValue = (
    variantId: string,
    attributeId: string,
    newItemId: string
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
                  : attr
              ),
            }
          : variant
      )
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
        attribute_value: attribute.attribute_item_id._id,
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
    <div className="space-y-6">
      {/* Existing Variants */}
      {existingVariants.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Product Variants ({existingVariants.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {existingVariants.map((variant) => (
              <div
                key={variant._id}
                className="border rounded-lg p-4 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{variant.SKU}</Badge>
                    <Badge
                      variant={
                        variant.variant_type === "base"
                          ? "default"
                          : "secondary"
                      }
                    >
                      {variant.variant_type}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    {variant.variant_type !== "base" && (
                      <>
                        {variant.isEditing ? (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => saveExistingVariant(variant)}
                              disabled={loadingVariantId === variant._id}
                            >
                              {loadingVariantId === variant._id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Save className="h-4 w-4" />
                              )}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => cancelEditVariant(variant._id)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => startEditVariant(variant._id)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteVariant(variant._id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {/* Variant Details */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label>Regular Price ($)</Label>
                    {variant.isEditing ? (
                      <Input
                        type="number"
                        step="0.01"
                        value={variant.regular_price / 100}
                        onChange={(e) =>
                          updateExistingVariant(
                            variant._id,
                            "regular_price",
                            parseFloat(e.target.value) * 100
                          )
                        }
                      />
                    ) : (
                      <p className="text-sm font-medium">
                        ${(variant.regular_price / 100).toFixed(2)}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label>Special Price ($)</Label>
                    {variant.isEditing ? (
                      <Input
                        type="number"
                        step="0.01"
                        value={
                          variant.special_price
                            ? variant.special_price / 100
                            : ""
                        }
                        onChange={(e) =>
                          updateExistingVariant(
                            variant._id,
                            "special_price",
                            e.target.value
                              ? parseFloat(e.target.value) * 100
                              : undefined
                          )
                        }
                        placeholder="Optional"
                      />
                    ) : (
                      <p className="text-sm font-medium">
                        {variant.special_price
                          ? `$${(variant.special_price / 100).toFixed(2)}`
                          : "N/A"}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label>Stock</Label>
                    {variant.isEditing ? (
                      <Input
                        type="number"
                        value={variant.stock}
                        onChange={(e) =>
                          updateExistingVariant(
                            variant._id,
                            "stock",
                            e.target.value
                          )
                        }
                      />
                    ) : (
                      <p className="text-sm font-medium">{variant.stock}</p>
                    )}
                  </div>
                </div>

                {/* Variant Attributes */}
                <div>
                  <Label className="text-sm font-medium">Attributes</Label>
                  {loadingAttributes ? (
                    <div className="flex items-center gap-2 mt-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <p className="text-sm text-muted-foreground">
                        Loading attributes...
                      </p>
                    </div>
                  ) : variant.attributes && variant.attributes.length > 0 ? (
                    <div className="space-y-2 mt-2">
                      {variant.attributes.map((attr) => (
                        <div
                          key={attr._id}
                          className="flex items-center gap-2 p-2 border rounded"
                        >
                          <div className="flex-1">
                            <span className="text-sm font-medium">
                              {attr.attribute_id.name}:
                            </span>
                            {attr.isEditing ? (
                              <Select
                                value={attr.attribute_item_id._id}
                                onValueChange={(value) =>
                                  updateAttributeValue(
                                    variant._id,
                                    attr._id,
                                    value
                                  )
                                }
                              >
                                <SelectTrigger className="w-full mt-1">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {getAttributeItemsForAttribute(
                                    attr.attribute_id._id
                                  ).map((item) => (
                                    <SelectItem key={item._id} value={item._id}>
                                      {item.item_name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <span className="text-sm ml-2">
                                {attr.attribute_item_id.item_name}
                              </span>
                            )}
                          </div>
                          {variant.variant_type !== "base" && (
                            <div className="flex items-center gap-1">
                              {attr.isEditing ? (
                                <>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      saveAttributeEdit(variant._id, attr._id)
                                    }
                                  >
                                    <Save className="h-3 w-3" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      cancelEditAttribute(variant._id, attr._id)
                                    }
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    startEditAttribute(variant._id, attr._id)
                                  }
                                >
                                  <Edit2 className="h-3 w-3" />
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground mt-2">
                      {variant.variant_type === "base"
                        ? "Base variant (no attributes)"
                        : "No attributes found"}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Add New Variants */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Add New Product Variants
            </span>
            <Button onClick={addVariant} variant="outline" size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Variant
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {variants.map((variant, variantIndex) => (
            <div key={variantIndex} className="border rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Variant {variantIndex + 1}</h4>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => removeVariant(variantIndex)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              {/* Attributes */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Attributes</Label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addAttribute(variantIndex)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Attribute
                  </Button>
                </div>

                {variant.attributes.map((attribute, attributeIndex) => (
                  <div
                    key={attributeIndex}
                    className="grid grid-cols-3 gap-4 items-end"
                  >
                    <div>
                      <Label>Attribute Type</Label>
                      <Select
                        value={attribute.attribute_id}
                        onValueChange={(value) =>
                          updateAttribute(
                            variantIndex,
                            attributeIndex,
                            "attribute_id",
                            value
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select attribute" />
                        </SelectTrigger>
                        <SelectContent>
                          {attributes.map((attr) => (
                            <SelectItem key={attr._id} value={attr._id}>
                              {attr.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Attribute Value</Label>
                      <Select
                        value={attribute.items}
                        onValueChange={(value) =>
                          updateAttribute(
                            variantIndex,
                            attributeIndex,
                            "items",
                            value
                          )
                        }
                        disabled={!attribute.attribute_id}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select value" />
                        </SelectTrigger>
                        <SelectContent>
                          {getAttributeItemsForAttribute(
                            attribute.attribute_id
                          ).map((item) => (
                            <SelectItem key={item._id} value={item._id}>
                              {item.item_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() =>
                        removeAttribute(variantIndex, attributeIndex)
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              {/* Pricing and Stock */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Regular Price ($)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={variant.regular_price / 100}
                    onChange={(e) =>
                      updateVariant(
                        variantIndex,
                        "regular_price",
                        parseFloat(e.target.value) * 100
                      )
                    }
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <Label>Special Price ($) - Optional</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={
                      variant.special_price ? variant.special_price / 100 : ""
                    }
                    onChange={(e) =>
                      updateVariant(
                        variantIndex,
                        "special_price",
                        e.target.value
                          ? parseFloat(e.target.value) * 100
                          : undefined
                      )
                    }
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <Label>Stock</Label>
                  <Input
                    type="number"
                    min="0"
                    value={variant.stock}
                    onChange={(e) =>
                      updateVariant(variantIndex, "stock", e.target.value)
                    }
                    placeholder="0"
                  />
                </div>
              </div>
            </div>
          ))}

          {variants.length > 0 && (
            <div className="flex justify-end">
              <Button
                onClick={handleSaveVariants}
                disabled={isLoading || !productId}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Variants"
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
