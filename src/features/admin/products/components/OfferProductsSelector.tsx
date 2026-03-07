"use client";

import { useState, useEffect } from "react";
import { Check, ChevronsUpDown, X, Gift, ImageIcon, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ProductOffer } from "../types/products.types";
import { getFullUrl } from "@/lib/uploadToCloud";

interface BaseProduct {
  _id: string;
  title: string;
  slug: string;
  images?: string[];
  SKU: string;
  regular_price: number;
  special_price?: number;
}

interface OfferProductsSelectorProps {
  value?: ProductOffer;
  onChange: (value: ProductOffer | undefined) => void;
  excludeId?: string; // Exclude current product from selection
  onImageFileChange?: (file: File | undefined) => void; // Callback for image file changes
}

export function OfferProductsSelector({
  value,
  onChange,
  excludeId,
  onImageFileChange,
}: OfferProductsSelectorProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [products, setProducts] = useState<BaseProduct[]>([]);
  const [selectedProductsData, setSelectedProductsData] = useState<
    BaseProduct[]
  >([]);
  const [loading, setLoading] = useState(false);

  // Local state for form fields
  const [title, setTitle] = useState(value?.title || "");
  const [description, setDescription] = useState(value?.description || "");
  const [offerType, setOfferType] = useState<"percentage" | "value">(
    value?.offer_type || "percentage"
  );
  const [offerValue, setOfferValue] = useState(value?.value?.toString() || "");
  const [validity, setValidity] = useState(value?.validity?.toString() || "");
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(
    value?.products || []
  );
  const [offerImage, setOfferImage] = useState<string | File | undefined>(
    value?.offer_image
  );

  // Fetch base products (not variants) for selection
  const fetchProducts = async (search?: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        limit: "100",
        status: "active",
        type: "single", // Only get single products, not combo or raw-material
      });
      if (search) {
        params.append("search", search);
      }

      const res = await fetch(`/api/admin/products?${params}`);
      const json = await res.json();

      if (json?.success && json?.data?.products) {
        // Filter out the excluded product and combo products
        const filteredProducts = json.data.products.filter(
          (p: BaseProduct) => p._id !== excludeId
        );
        setProducts(filteredProducts);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
      toast.error("Failed to fetch products");
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchProducts();
  }, [excludeId]);

  // Fetch details for selected product IDs
  useEffect(() => {
    const fetchSelectedProducts = async () => {
      if (selectedProductIds.length === 0) {
        setSelectedProductsData([]);
        return;
      }

      try {
        const res = await fetch(`/api/admin/products?limit=100`);
        const json = await res.json();

        if (json?.success && json?.data?.products) {
          const allProducts = json.data.products;
          const selected = allProducts.filter((p: BaseProduct) =>
            selectedProductIds.includes(p._id)
          );
          setSelectedProductsData(selected);
        }
      } catch (error) {
        console.error("Error fetching selected products:", error);
      }
    };

    fetchSelectedProducts();
  }, [selectedProductIds]);

  // Update parent when local state changes
  useEffect(() => {
    if (title || offerValue || selectedProductIds.length > 0) {
      onChange({
        title,
        description: description || undefined,
        offer_type: offerType,
        value: parseFloat(offerValue) || 0,
        validity: validity ? parseFloat(validity) : undefined,
        products: selectedProductIds,
        offer_image: typeof offerImage === "string" ? offerImage : undefined,
      });
    } else {
      onChange(undefined);
    }
  }, [title, description, offerType, offerValue, validity, selectedProductIds, offerImage]);

  const handleSelectProduct = (productId: string) => {
    if (selectedProductIds.includes(productId)) {
      setSelectedProductIds(
        selectedProductIds.filter((id) => id !== productId)
      );
    } else {
      setSelectedProductIds([...selectedProductIds, productId]);
    }
  };

  const handleRemoveProduct = (productId: string) => {
    setSelectedProductIds(selectedProductIds.filter((id) => id !== productId));
  };

  const handleSearch = (searchValue: string) => {
    setSearchTerm(searchValue);
    fetchProducts(searchValue);
  };

  const handleClear = () => {
    setTitle("");
    setDescription("");
    setOfferType("percentage");
    setOfferValue("");
    setValidity("");
    setSelectedProductIds([]);
    setOfferImage(undefined);
    onChange(undefined);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be less than 5MB");
      return;
    }

    setOfferImage(file);
    onImageFileChange?.(file);
    toast.success("Offer image selected");
  };

  const handleRemoveImage = () => {
    setOfferImage(undefined);
    onImageFileChange?.(undefined);
  };

  // Helper to get image URL for display
  const getImageUrl = (): string | undefined => {
    if (!offerImage) return undefined;
    if (offerImage instanceof File) {
      return URL.createObjectURL(offerImage);
    }
    return getFullUrl(offerImage);
  };

  return (
    <Card className="border-2 border-dashed border-gray-300 bg-gray-50/50">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Gift className="h-5 w-5 text-purple-600" />
          Offer Products (Optional)
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Define special offers that customers will receive after purchasing
          this product
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Offer Title - Required */}
        <div className="space-y-2">
          <Label htmlFor="offer-title">
            Offer Title <span className="text-red-500">*</span>
          </Label>
          <Input
            id="offer-title"
            placeholder="e.g., You will get 20% discount on these products"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        {/* Offer Description - Optional */}
        <div className="space-y-2">
          <Label htmlFor="offer-description">
            Offer Description (Optional)
          </Label>
          <Textarea
            id="offer-description"
            placeholder="Additional details about the offer..."
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {/* Offer Image - Optional */}
        <div className="space-y-2">
          <Label htmlFor="offer-image">Offer Image (Optional)</Label>
          <div className="flex items-start gap-4">
            {/* Image Preview */}
            <div className="w-32 h-32 bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg overflow-hidden flex-shrink-0">
              {getImageUrl() ? (
                <img
                  src={getImageUrl()}
                  alt="Offer preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <ImageIcon className="h-8 w-8 text-gray-400" />
                </div>
              )}
            </div>

            {/* Upload Controls */}
            <div className="flex-1 space-y-2">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                id="offer-image-input"
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => document.getElementById("offer-image-input")?.click()}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  {getImageUrl() ? "Change Image" : "Upload Image"}
                </Button>
                {getImageUrl() && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={handleRemoveImage}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Remove
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Upload an image to display with this offer. Recommended size: 400x300px. Max size: 5MB.
              </p>
            </div>
          </div>
        </div>

        {/* Offer Type and Value - Required */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="offer-type">
              Offer Type <span className="text-red-500">*</span>
            </Label>
            <Select
              value={offerType}
              onValueChange={(v: "percentage" | "value") => setOfferType(v)}
            >
              <SelectTrigger id="offer-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="percentage">Percentage (%)</SelectItem>
                <SelectItem value="value">Fixed Amount (৳)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="offer-value">
              Offer Value <span className="text-red-500">*</span>
            </Label>
            <Input
              id="offer-value"
              type="number"
              min="0"
              step="0.01"
              placeholder={offerType === "percentage" ? "20" : "100"}
              value={offerValue}
              onChange={(e) => setOfferValue(e.target.value)}
            />
          </div>
        </div>

        {/* Validity - Optional */}
        <div className="space-y-2">
          <Label htmlFor="offer-validity">Validity (Optional) - in hours</Label>
          <Input
            id="offer-validity"
            type="number"
            min="0"
            step="1"
            placeholder="e.g., 48 for 48 hours. Leave empty for session-based"
            value={validity}
            onChange={(e) => setValidity(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            If set, the offer will be valid for the specified hours after
            purchase. If empty, the offer expires when customer closes the modal
            or browser.
          </p>
        </div>

        {/* Products Selection - Required */}
        <div className="space-y-2">
          <Label>
            Select Products <span className="text-red-500">*</span>
          </Label>

          {/* Selected Products Display - Card Style */}
          {selectedProductsData.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
              {selectedProductsData.map((product) => (
                <div
                  key={product._id}
                  className="relative group flex items-center gap-2 p-2 bg-white border-2 border-purple-200 rounded-md"
                >
                  {/* Product Image */}
                  <div className="w-12 h-12 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                    {product.images && product.images[0] ? (
                      <img
                        src={getFullUrl(product.images[0])}
                        alt={product.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-200">
                        <Gift className="h-5 w-5 text-gray-400" />
                      </div>
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="flex-1 min-w-0">
                    <p
                      className="text-xs font-medium truncate"
                      title={product.title}
                    >
                      {product.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      ৳{product.special_price || product.regular_price}
                    </p>
                  </div>

                  {/* Remove Button */}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 hover:bg-red-100 hover:text-red-600 shrink-0"
                    onClick={() => handleRemoveProduct(product._id)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Product Selector */}
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={open}
                className="w-full justify-between"
              >
                <span className="truncate">
                  {selectedProductIds.length > 0
                    ? `${selectedProductIds.length} product(s) selected`
                    : "Select products for offer..."}
                </span>
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-full p-0" align="start">
              <Command>
                <CommandInput
                  placeholder="Search products..."
                  value={searchTerm}
                  onValueChange={handleSearch}
                />
                <CommandEmpty>
                  {loading ? "Loading..." : "No products found."}
                </CommandEmpty>
                <CommandGroup>
                  <ScrollArea className="h-64">
                    {products.map((product) => (
                      <CommandItem
                        key={product._id}
                        value={product.title}
                        onSelect={() => {
                          handleSelectProduct(product._id);
                        }}
                        className="flex items-center gap-3 cursor-pointer py-3"
                      >
                        {/* Product Image in Dropdown */}
                        <div className="w-10 h-10 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                          {product.images && product.images[0] ? (
                            <img
                              src={getFullUrl(product.images[0])}
                              alt={product.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gray-200">
                              <Gift className="h-4 w-4 text-gray-400" />
                            </div>
                          )}
                        </div>

                        {/* Product Info */}
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">
                            {product.title}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            SKU: {product.SKU} | ৳
                            {product.special_price || product.regular_price}
                          </div>
                        </div>

                        {/* Selection Check */}
                        <Check
                          className={`h-4 w-4 shrink-0 ${
                            selectedProductIds.includes(product._id)
                              ? "text-purple-600 opacity-100"
                              : "opacity-0"
                          }`}
                        />
                      </CommandItem>
                    ))}
                  </ScrollArea>
                </CommandGroup>
              </Command>
            </PopoverContent>
          </Popover>

          {selectedProductIds.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {selectedProductIds.length} product(s) selected for this offer
            </p>
          )}
        </div>

        {/* Clear Button */}
        {(title || offerValue || selectedProductIds.length > 0 || offerImage) && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClear}
            className="w-full"
          >
            <X className="h-4 w-4 mr-2" />
            Clear Offer Products
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export default OfferProductsSelector;
