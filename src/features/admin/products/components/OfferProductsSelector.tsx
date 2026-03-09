"use client";

import { useState, useEffect } from "react";
import {
  Check,
  ChevronsUpDown,
  X,
  Gift,
  ImageIcon,
  Upload,
  Percent,
  DollarSign,
  Clock,
  Info,
  Sparkles,
  Truck,
} from "lucide-react";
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
import { Card, CardContent, CardTitle } from "@/components/ui/card";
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
  excludeId?: string;
  onImageFileChange?: (file: File | undefined) => void;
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
  const [offerType, setOfferType] = useState<
    "percentage" | "value" | "free_delivery"
  >(value?.offer_type || "percentage");
  const [offerValue, setOfferValue] = useState(value?.value?.toString() || "");
  const [validity, setValidity] = useState(value?.validity?.toString() || "");
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(
    value?.products || [],
  );
  const [offerImage, setOfferImage] = useState<string | File | undefined>(
    value?.offer_image,
  );

  // Fetch base products for selection
  const fetchProducts = async (search?: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        limit: "100",
        status: "active",
        type: "single",
      });
      if (search) {
        params.append("search", search);
      }

      const res = await fetch(`/api/admin/products?${params}`);
      const json = await res.json();

      if (json?.success && json?.data?.products) {
        const filteredProducts = json.data.products.filter(
          (p: BaseProduct) => p._id !== excludeId,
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
            selectedProductIds.includes(p._id),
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
    if (title || selectedProductIds.length > 0) {
      onChange({
        title,
        description: description || undefined,
        offer_type: offerType,
        value: offerType === "free_delivery" ? undefined : (parseFloat(offerValue) || 0),
        validity: validity ? parseFloat(validity) : undefined,
        products: selectedProductIds,
        offer_image: typeof offerImage === "string" ? offerImage : undefined,
      });
    } else {
      onChange(undefined);
    }
  }, [
    title,
    description,
    offerType,
    offerValue,
    validity,
    selectedProductIds,
    offerImage,
  ]);

  const handleSelectProduct = (productId: string) => {
    if (selectedProductIds.includes(productId)) {
      setSelectedProductIds(
        selectedProductIds.filter((id) => id !== productId),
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

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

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

  const getImageUrl = (): string | undefined => {
    if (!offerImage) return undefined;
    if (offerImage instanceof File) {
      return URL.createObjectURL(offerImage);
    }
    return getFullUrl(offerImage);
  };

  const hasRequiredFields =
    title &&
    (offerType === "free_delivery" || offerValue) &&
    selectedProductIds.length > 0;

  return (
    <Card className="border border-purple-100 dark:border-purple-900/30 shadow-sm overflow-hidden">
      {/* Header with gradient background */}
      <div className="bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 px-6 py-4">
        <CardTitle className="flex items-center gap-2 text-white text-lg">
          <Sparkles className="h-5 w-5" />
          Offer Products
          <Badge
            variant="secondary"
            className="ml-2 bg-white/20 text-white hover:bg-white/30 border-0"
          >
            Optional
          </Badge>
        </CardTitle>
        <p className="text-sm text-white/90 mt-1">
          Customers will receive special offers after purchasing this product
        </p>
      </div>

      <CardContent className="p-6 space-y-6">
        {/* Offer Title Section */}
        <div className="space-y-2">
          <Label
            htmlFor="offer-title"
            className="text-sm font-semibold flex items-center gap-1.5"
          >
            <Gift className="h-4 w-4 text-purple-500" />
            Offer Title
            <span className="text-red-500">*</span>
          </Label>
          <Input
            id="offer-title"
            placeholder="e.g., Get 20% off on selected products"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="border-purple-100 focus-visible:ring-purple-500"
          />
        </div>

        {/* Offer Description Section */}
        <div className="space-y-2">
          <Label
            htmlFor="offer-description"
            className="text-sm font-medium flex items-center gap-1.5"
          >
            <Info className="h-4 w-4 text-gray-400" />
            Description
            <span className="text-xs text-muted-foreground font-normal">
              (optional)
            </span>
          </Label>
          <Textarea
            id="offer-description"
            placeholder="Add more details about this offer..."
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="resize-none border-purple-100 focus-visible:ring-purple-500"
          />
        </div>

        {/* Offer Image Section - Enhanced */}
        <div className="space-y-3">
          <Label className="text-sm font-medium flex items-center gap-1.5">
            <ImageIcon className="h-4 w-4 text-purple-500" />
            Offer Banner Image
            <span className="text-xs text-muted-foreground font-normal">
              (optional)
            </span>
          </Label>
          <div className="space-y-3">
            {/* Image Preview - Full Width */}
            <div className="relative group w-full">
              <div
                className={`w-full h-48 rounded-xl overflow-hidden border-2 transition-all duration-200 ${
                  getImageUrl()
                    ? "border-purple-200 shadow-lg"
                    : "border-dashed border-gray-300 bg-gradient-to-br from-purple-50 to-pink-50"
                }`}
              >
                {getImageUrl() ? (
                  <img
                    src={getImageUrl()}
                    alt="Offer preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center">
                    <ImageIcon className="h-12 w-12 text-purple-300 mb-2" />
                    <span className="text-sm text-purple-400">No banner image</span>
                  </div>
                )}
              </div>
              {/* Remove button overlay */}
              {getImageUrl() && (
                <button
                  onClick={handleRemoveImage}
                  className="absolute top-3 right-3 w-8 h-8 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center shadow-lg transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Upload Controls - Full Width */}
            <div className="space-y-3">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                id="offer-image-input"
              />
              <div className="flex items-center justify-between">
                <Button
                  type="button"
                  variant={getImageUrl() ? "secondary" : "default"}
                  onClick={() =>
                    document.getElementById("offer-image-input")?.click()
                  }
                  className={
                    getImageUrl() ? "" : "bg-purple-600 hover:bg-purple-700"
                  }
                >
                  <Upload className="h-4 w-4 mr-2" />
                  {getImageUrl() ? "Change Banner Image" : "Upload Banner Image"}
                </Button>
                <div className="text-xs text-muted-foreground flex gap-4">
                  <span>• Recommended: <span className="font-medium">600 x 300px</span></span>
                  <span>• Max: <span className="font-medium">5MB</span></span>
                  <span>• JPG, PNG, WebP</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-100" />

        {/* Offer Type and Value - Enhanced */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label
              htmlFor="offer-type"
              className="text-sm font-semibold flex items-center gap-1.5"
            >
              <Percent className="h-4 w-4 text-purple-500" />
              Offer Type
              <span className="text-red-500">*</span>
            </Label>
            <Select
              value={offerType}
              onValueChange={(v: "percentage" | "value" | "free_delivery") => setOfferType(v)}
            >
              <SelectTrigger
                id="offer-type"
                className="border-purple-100 w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="percentage">
                  <div className="flex items-center gap-2">
                    <Percent className="h-4 w-4 text-purple-500" />
                    <span>Percentage Discount</span>
                  </div>
                </SelectItem>
                <SelectItem value="value">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-green-500" />
                    <span>Fixed Amount (৳)</span>
                  </div>
                </SelectItem>
                <SelectItem value="free_delivery">
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-blue-500" />
                    <span>Free Delivery</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {offerType !== "free_delivery" ? (
            <div className="space-y-2">
              <Label
                htmlFor="offer-value"
                className="text-sm font-semibold flex items-center gap-1.5"
              >
                {offerType === "percentage" ? (
                  <Percent className="h-4 w-4 text-purple-500" />
                ) : (
                  <DollarSign className="h-4 w-4 text-green-500" />
                )}
                Offer Value
                <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="offer-value"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder={offerType === "percentage" ? "20" : "100"}
                  value={offerValue}
                  onChange={(e) => setOfferValue(e.target.value)}
                  className="border-purple-100 focus-visible:ring-purple-500 pr-10"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">
                  {offerType === "percentage" ? "%" : "৳"}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-blue-500" />
                Free Delivery Applied
              </Label>
              <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <Truck className="h-5 w-5 text-blue-500" />
                <span className="text-sm text-blue-700">
                  Customer will get free delivery on this offer
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Validity Section - Enhanced */}
        <div className="space-y-2">
          <Label
            htmlFor="offer-validity"
            className="text-sm font-medium flex items-center gap-1.5"
          >
            <Clock className="h-4 w-4 text-orange-500" />
            Offer Validity
            <span className="text-xs text-muted-foreground font-normal">
              (optional)
            </span>
          </Label>
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Input
                id="offer-validity"
                type="number"
                min="0"
                step="1"
                placeholder="48"
                value={validity}
                onChange={(e) => setValidity(e.target.value)}
                className="border-purple-100 focus-visible:ring-purple-500 pr-16"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                hours
              </span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground flex items-start gap-1.5">
            <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
            <span>
              If set, offer expires after the specified hours. If empty, offer
              is session-based (expires on browser close).
            </span>
          </p>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-100" />

        {/* Products Selection - Enhanced */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold flex items-center gap-1.5">
            <Gift className="h-4 w-4 text-purple-500" />
            Select Products for Offer
            <span className="text-red-500">*</span>
          </Label>

          {/* Selected Products Display - Enhanced Cards */}
          {selectedProductsData.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl border border-purple-100">
              {selectedProductsData.map((product) => (
                <div
                  key={product._id}
                  className="group relative flex items-center gap-3 p-3 bg-white rounded-lg shadow-sm border border-purple-100 hover:border-purple-300 hover:shadow-md transition-all"
                >
                  {/* Product Image */}
                  <div className="w-14 h-14 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg overflow-hidden flex-shrink-0">
                    {product.images && product.images[0] ? (
                      <img
                        src={getFullUrl(product.images[0])}
                        alt={product.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Gift className="h-6 w-6 text-gray-400" />
                      </div>
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="flex-1 min-w-0">
                    <p
                      className="text-sm font-semibold text-gray-900 truncate"
                      title={product.title}
                    >
                      {product.title}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      {product.special_price ? (
                        <>
                          <span className="text-sm font-bold text-green-600">
                            ৳{product.special_price}
                          </span>
                          <span className="text-xs text-gray-400 line-through">
                            ৳{product.regular_price}
                          </span>
                        </>
                      ) : (
                        <span className="text-sm font-semibold text-gray-700">
                          ৳{product.regular_price}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Remove Button */}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 rounded-full hover:bg-red-50 hover:text-red-600 shrink-0"
                    onClick={() => handleRemoveProduct(product._id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Product Selector - Enhanced */}
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={open}
                className="w-full justify-between h-12 border-purple-100 hover:border-purple-300 hover:bg-purple-50"
              >
                <span className="flex items-center gap-2">
                  <Gift className="h-4 w-4 text-purple-500" />
                  <span className="truncate">
                    {selectedProductIds.length > 0
                      ? `${selectedProductIds.length} product${selectedProductIds.length > 1 ? "s" : ""} selected`
                      : "Choose products for this offer..."}
                  </span>
                </span>
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-full p-0" align="start">
              <Command>
                <CommandInput
                  placeholder="Search products by name or SKU..."
                  value={searchTerm}
                  onValueChange={handleSearch}
                  className="border-none"
                />
                <CommandEmpty>
                  {loading ? (
                    <div className="flex items-center justify-center py-8 text-muted-foreground">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-500 mr-2" />
                      Loading products...
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                      <Gift className="h-10 w-10 mb-2 opacity-50" />
                      <p>No products found</p>
                    </div>
                  )}
                </CommandEmpty>
                <CommandGroup>
                  <ScrollArea className="h-72">
                    {products.map((product) => (
                      <CommandItem
                        key={product._id}
                        value={product.title}
                        onSelect={() => {
                          handleSelectProduct(product._id);
                        }}
                        className="flex items-center gap-3 cursor-pointer py-3 px-3 hover:bg-purple-50"
                      >
                        {/* Product Image in Dropdown */}
                        <div className="w-12 h-12 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg overflow-hidden flex-shrink-0">
                          {product.images && product.images[0] ? (
                            <img
                              src={getFullUrl(product.images[0])}
                              alt={product.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Gift className="h-5 w-5 text-gray-400" />
                            </div>
                          )}
                        </div>

                        {/* Product Info */}
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate text-gray-900">
                            {product.title}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span className="bg-gray-100 px-1.5 py-0.5 rounded">
                              SKU: {product.SKU}
                            </span>
                            <span className="font-semibold text-green-600">
                              ৳{product.special_price || product.regular_price}
                            </span>
                          </div>
                        </div>

                        {/* Selection Check */}
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                            selectedProductIds.includes(product._id)
                              ? "bg-purple-500 border-purple-500"
                              : "border-gray-300"
                          }`}
                        >
                          {selectedProductIds.includes(product._id) && (
                            <Check className="h-3 w-3 text-white" />
                          )}
                        </div>
                      </CommandItem>
                    ))}
                  </ScrollArea>
                </CommandGroup>
              </Command>
            </PopoverContent>
          </Popover>

          {selectedProductIds.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground bg-purple-50 px-3 py-2 rounded-lg">
              <Check className="h-4 w-4 text-purple-500" />
              <span>
                <span className="font-semibold text-purple-700">
                  {selectedProductIds.length}
                </span>{" "}
                product
                {selectedProductIds.length > 1 ? "s" : ""} selected for this
                offer
              </span>
            </div>
          )}
        </div>

        {/* Clear Button - Enhanced */}
        {hasRequiredFields && (
          <div className="pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClear}
              className="w-full text-gray-500 hover:text-red-600 hover:bg-red-50 border border-dashed border-gray-300 hover:border-red-200"
            >
              <X className="h-4 w-4 mr-2" />
              Clear All Offer Data
            </Button>
          </div>
        )}

        {/* Validation Hint */}
        {!hasRequiredFields &&
          (title || offerValue || selectedProductIds.length > 0) && (
            <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">
              <Info className="h-4 w-4 shrink-0" />
              <span>
                Please complete all required fields: Title
                {offerType !== "free_delivery" && ", Offer Value"}
                , and select at least one product
              </span>
            </div>
          )}
      </CardContent>
    </Card>
  );
}

export default OfferProductsSelector;
