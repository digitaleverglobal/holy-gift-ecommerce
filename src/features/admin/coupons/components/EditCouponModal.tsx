"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  CalendarIcon,
  Percent,
  DollarSign,
  Edit,
  Loader2,
  Package,
  ShoppingBag,
  Ban,
  Tag,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

import { toast } from "sonner";
import {
  Coupon,
  updateCoupon,
  UpdateCouponData,
} from "../lib/api/couponServices";
import type { ApplicableType } from "../types/coupon.types";
import { getFullUrl } from "@/lib/uploadToCloud";

interface ProductOption {
  _id: string;
  title: string;
  images: string[];
}

interface CategoryOption {
  _id: string;
  title: string;
  productCount?: number;
}

interface BrandOption {
  _id: string;
  title: string;
}

const couponValidationSchema = z
  .object({
    coupon_code: z
      .string()
      .min(3, "Coupon code must be at least 3 characters")
      .max(20, "Coupon code must be less than 20 characters")
      .regex(
        /^[A-Z0-9]+$/,
        "Coupon code must contain only uppercase letters and numbers"
      ),
    description: z.string().min(1, "Description is required"),
    maximum_use: z.number().min(0, "Maximum use must be 0 or greater"),
    discount_type: z.enum(["percentage", "amount"]),
    coupon_amount: z.number().min(0.01, "Coupon amount must be greater than 0"),
    expiry_date: z.date(),
    applicable_type: z.enum(["all", "products", "categories"] as const),
    applicable_products: z.array(z.string()).optional(),
    applicable_categories: z.array(z.string()).optional(),
    excluded_categories: z.array(z.string()).optional(),
    excluded_brands: z.array(z.string()).optional(),
    minimum_purchase: z.number().optional(),
  })
  .refine(
    (data) => {
      if (data.discount_type === "percentage") {
        return data.coupon_amount <= 100;
      }
      return true;
    },
    {
      message: "Percentage discount cannot exceed 100%",
      path: ["coupon_amount"],
    }
  )
  .refine(
    (data) => {
      if (data.applicable_type === "products") {
        return data.applicable_products && data.applicable_products.length > 0;
      }
      return true;
    },
    {
      message: "At least one product must be selected",
      path: ["applicable_products"],
    }
  )
  .refine(
    (data) => {
      if (data.applicable_type === "categories") {
        return (
          data.applicable_categories && data.applicable_categories.length > 0
        );
      }
      return true;
    },
    {
      message: "At least one category must be selected",
      path: ["applicable_categories"],
    }
  );

type CouponInput = z.infer<typeof couponValidationSchema>;

interface EditCouponDialogProps {
  coupon: Coupon | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function EditCouponDialog({
  coupon,
  open,
  onOpenChange,
  onSuccess,
}: EditCouponDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [brands, setBrands] = useState<BrandOption[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [isLoadingBrands, setIsLoadingBrands] = useState(false);
  const [productSearchOpen, setProductSearchOpen] = useState(false);
  const [categorySearchOpen, setCategorySearchOpen] = useState(false);
  const [excludedCategorySearchOpen, setExcludedCategorySearchOpen] = useState(false);
  const [excludedBrandSearchOpen, setExcludedBrandSearchOpen] = useState(false);
  const [productSearchTerm, setProductSearchTerm] = useState("");
  const [categorySearchTerm, setCategorySearchTerm] = useState("");
  const [excludedCategorySearchTerm, setExcludedCategorySearchTerm] = useState("");
  const [excludedBrandSearchTerm, setExcludedBrandSearchTerm] = useState("");

  const form = useForm<CouponInput>({
    resolver: zodResolver(couponValidationSchema),
    defaultValues: {
      coupon_code: "",
      description: "",
      maximum_use: 1,
      discount_type: "percentage",
      coupon_amount: 0,
      applicable_type: "all",
      applicable_products: [],
      applicable_categories: [],
      excluded_categories: [],
      excluded_brands: [],
      minimum_purchase: undefined,
    },
  });

  const watchDiscountType = form.watch("discount_type");
  const watchApplicableType = form.watch("applicable_type");
  const watchSelectedProducts = form.watch("applicable_products") || [];
  const watchSelectedCategories = form.watch("applicable_categories") || [];
  const watchSelectedExcludedCategories = form.watch("excluded_categories") || [];
  const watchSelectedExcludedBrands = form.watch("excluded_brands") || [];

  // Fetch products function - defined before useEffect
  const fetchProducts = async () => {
    setIsLoadingProducts(true);
    try {
      const res = await fetch(
        "/api/admin/products?limit=100&status=active&page=1"
      );
      const json = await res.json();
      console.log(
        "EditCouponModal products response:",
        json?.success ? "success" : "failed",
        json?.data?.products?.length || 0
      );
      if (json?.success && json?.data?.products) {
        setProducts(json.data.products);
      } else {
        console.log("Products API response:", json);
        setProducts([]);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
      setProducts([]);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const fetchCategories = async () => {
    setIsLoadingCategories(true);
    try {
      const res = await fetch("/api/categories?includeProductCount=true");
      const json = await res.json();
      console.log(
        "EditCouponModal categories response:",
        json?.success ? "success" : "failed"
      );
      if (json?.success) {
        setCategories(json.data.categories || []);
      } else {
        console.log("Categories API response:", json);
        setCategories([]);
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
      setCategories([]);
    } finally {
      setIsLoadingCategories(false);
    }
  };

  const fetchBrands = async () => {
    setIsLoadingBrands(true);
    try {
      const res = await fetch("/api/admin/brands?limit=100");
      const json = await res.json();
      if (json?.success && json?.data?.brands) {
        setBrands(json.data.brands);
      }
    } catch (error) {
      console.error("Error fetching brands:", error);
      setBrands([]);
    } finally {
      setIsLoadingBrands(false);
    }
  };

  // Fetch products and categories when dialog opens
  useEffect(() => {
    if (open) {
      fetchProducts();
      fetchCategories();
      fetchBrands();
    }
  }, [open]);

  // Update form when coupon changes
  useEffect(() => {
    if (coupon) {
      // Handle both populated objects and string IDs
      const productIds: string[] = (coupon.applicable_products || []).map(
        (p: any) => (typeof p === "string" ? p : p._id?.toString() || p)
      );
      const categoryIds: string[] = (coupon.applicable_categories || []).map(
        (c: any) => (typeof c === "string" ? c : c._id?.toString() || c)
      );
      const excludedCategoryIds: string[] = ((coupon as any).excluded_categories || []).map(
        (c: any) => (typeof c === "string" ? c : c._id?.toString() || c)
      );
      const excludedBrandIds: string[] = ((coupon as any).excluded_brands || []).map(
        (b: any) => (typeof b === "string" ? b : b._id?.toString() || b)
      );

      form.reset({
        coupon_code: coupon.coupon_code,
        description: coupon.description,
        maximum_use: coupon.maximum_use,
        discount_type: coupon.discount_type,
        coupon_amount: coupon.coupon_amount,
        expiry_date: new Date(coupon.expiry_date),
        applicable_type: coupon.applicable_type || "all",
        applicable_products: productIds,
        applicable_categories: categoryIds,
        excluded_categories: excludedCategoryIds,
        excluded_brands: excludedBrandIds,
        minimum_purchase: (coupon as any).minimum_purchase || undefined,
      });
    }
  }, [coupon, form]);

  const handleSubmit = async (data: CouponInput) => {
    if (!coupon) return;

    setIsSubmitting(true);
    try {
      const updateData: UpdateCouponData = {
        ...data,
        coupon_code: data.coupon_code.toUpperCase(),
        expiry_date: data.expiry_date.toISOString(),
        applicable_type: data.applicable_type as ApplicableType,
        applicable_products:
          data.applicable_type === "products" ? data.applicable_products : [],
        applicable_categories:
          data.applicable_type === "categories"
            ? data.applicable_categories
            : [],
        excluded_categories: data.excluded_categories || [],
        excluded_brands: data.excluded_brands || [],
      };

      const response = await updateCoupon(coupon._id, updateData);

      if (response.success) {
        toast.success("Coupon updated successfully");
        onOpenChange(false);
        onSuccess();
      } else {
        toast.error("Failed to update coupon");
      }
    } catch (error: any) {
      console.error("Error updating coupon:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to update coupon"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleProduct = (productId: string) => {
    const current = watchSelectedProducts;
    const newValues = current.includes(productId)
      ? current.filter((id) => id !== productId)
      : [...current, productId];
    form.setValue("applicable_products", newValues);
  };

  const toggleCategory = (categoryId: string) => {
    const current = watchSelectedCategories;
    const newValues = current.includes(categoryId)
      ? current.filter((id) => id !== categoryId)
      : [...current, categoryId];
    form.setValue("applicable_categories", newValues);
  };

  const toggleExcludedCategory = (categoryId: string) => {
    const current = watchSelectedExcludedCategories;
    const newValues = current.includes(categoryId)
      ? current.filter((id) => id !== categoryId)
      : [...current, categoryId];
    form.setValue("excluded_categories", newValues);
  };

  const toggleExcludedBrand = (brandId: string) => {
    const current = watchSelectedExcludedBrands;
    const newValues = current.includes(brandId)
      ? current.filter((id) => id !== brandId)
      : [...current, brandId];
    form.setValue("excluded_brands", newValues);
  };

  // Filter products based on search
  const filteredProducts = products.filter((p) =>
    p.title.toLowerCase().includes(productSearchTerm.toLowerCase())
  );

  // Filter categories based on search
  const filteredCategories = categories.filter((c) =>
    c.title.toLowerCase().includes(categorySearchTerm.toLowerCase())
  );

  // Filter excluded categories based on search
  const filteredExcludedCategories = categories.filter((c) =>
    c.title.toLowerCase().includes(excludedCategorySearchTerm.toLowerCase())
  );

  // Filter excluded brands based on search
  const filteredExcludedBrands = brands.filter((b) =>
    b.title.toLowerCase().includes(excludedBrandSearchTerm.toLowerCase())
  );

  if (!coupon) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-r from-blue-100 to-cyan-100 rounded-lg">
              <Edit className="h-6 w-6 text-blue-600" />
            </div>
            Edit Coupon
          </DialogTitle>
          <DialogDescription>Update the coupon information</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="coupon_code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Coupon Code *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., SAVE20"
                        {...field}
                        onChange={(e) =>
                          field.onChange(e.target.value.toUpperCase())
                        }
                        className="font-mono"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="maximum_use"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Maximum Uses *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="100"
                        min="0"
                        {...field}
                        onChange={(e) =>
                          field.onChange(Number.parseInt(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe what this coupon offers..."
                      className="resize-none"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="discount_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Discount Type *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select discount type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="percentage">
                          <div className="flex items-center gap-2">
                            <Percent className="h-4 w-4" />
                            Percentage
                          </div>
                        </SelectItem>
                        <SelectItem value="amount">
                          <div className="flex items-center gap-2">
                            <DollarSign className="h-4 w-4" />
                            Fixed Amount
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="coupon_amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {watchDiscountType === "percentage"
                        ? "Percentage (%)"
                        : "Amount (৳)"}{" "}
                      *
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder={
                          watchDiscountType === "percentage" ? "20" : "50"
                        }
                        min="0"
                        max={
                          watchDiscountType === "percentage" ? "100" : undefined
                        }
                        step={watchDiscountType === "percentage" ? "1" : "0.01"}
                        {...field}
                        onChange={(e) =>
                          field.onChange(Number.parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="expiry_date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Expiry Date *</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP")
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                      />
                    </PopoverContent>
                  </Popover>
                  <FormDescription>
                    Date when this coupon will expire
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="minimum_purchase"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Minimum Purchase Amount (Optional)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="e.g., 400"
                      min="0"
                      step="0.01"
                      {...field}
                      value={field.value || ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value === "") {
                          field.onChange(undefined);
                        } else {
                          const numValue = Number.parseFloat(value);
                          field.onChange(
                            isNaN(numValue) ? undefined : numValue
                          );
                        }
                      }}
                    />
                  </FormControl>
                  <FormDescription>
                    Minimum cart subtotal required to apply this coupon. Leave
                    empty to apply on any amount.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Applicability Section */}
            <div className="space-y-4 p-4 bg-gray-50 rounded-lg border">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-gray-600" />
                <h3 className="font-semibold text-gray-900">
                  Coupon Applicability
                </h3>
              </div>

              <FormField
                control={form.control}
                name="applicable_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Where can this coupon be used?</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        value={field.value}
                        className="flex flex-col gap-3"
                      >
                        <div className="flex items-center space-x-2 border rounded-lg p-3 bg-white hover:bg-gray-50 transition-colors">
                          <RadioGroupItem value="all" id="edit-all" />
                          <label
                            htmlFor="edit-all"
                            className="flex-1 cursor-pointer flex items-center gap-3"
                          >
                            <div className="flex-1">
                              <div className="font-medium">All Products</div>
                              <div className="text-sm text-gray-500">
                                Coupon applies to entire order
                              </div>
                            </div>
                          </label>
                        </div>

                        <div className="flex items-center space-x-2 border rounded-lg p-3 bg-white hover:bg-gray-50 transition-colors">
                          <RadioGroupItem value="products" id="edit-products" />
                          <label
                            htmlFor="edit-products"
                            className="flex-1 cursor-pointer flex items-center gap-3"
                          >
                            <Package className="h-8 w-8 text-purple-600" />
                            <div className="flex-1">
                              <div className="font-medium">
                                Specific Products
                              </div>
                              <div className="text-sm text-gray-500">
                                Coupon applies only to selected products
                              </div>
                            </div>
                          </label>
                        </div>

                        <div className="flex items-center space-x-2 border rounded-lg p-3 bg-white hover:bg-gray-50 transition-colors">
                          <RadioGroupItem
                            value="categories"
                            id="edit-categories"
                          />
                          <label
                            htmlFor="edit-categories"
                            className="flex-1 cursor-pointer flex items-center gap-3"
                          >
                            <ShoppingBag className="h-8 w-8 text-blue-600" />
                            <div className="flex-1">
                              <div className="font-medium">
                                Specific Categories
                              </div>
                              <div className="text-sm text-gray-500">
                                Coupon applies to all products in selected
                                categories
                              </div>
                            </div>
                          </label>
                        </div>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Product Selector */}
              {watchApplicableType === "products" && (
                <div className="space-y-3 pl-2 border-l-4 border-purple-500">
                  <FormLabel className="text-sm font-medium">
                    Selected Products ({watchSelectedProducts.length}) *
                  </FormLabel>

                  {/* Selected Products Tags - Always visible at top */}
                  {watchSelectedProducts.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-3 bg-purple-50 rounded-md border border-purple-200">
                      {watchSelectedProducts.map((productId) => {
                        const product = products.find(
                          (p) => p._id === productId
                        );
                        return product ? (
                          <div
                            key={productId}
                            className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white text-purple-700 text-sm font-medium border border-purple-300 shadow-sm"
                          >
                            <img
                              src={
                                getFullUrl(product.images?.[0]) ||
                                "/placeholder.png"
                              }
                              alt={product.title}
                              className="w-10 h-10 rounded-md object-cover border border-gray-200"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src =
                                  "/placeholder.png";
                              }}
                            />
                            <span className="flex-1 truncate">
                              {product.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleProduct(productId)}
                              className="hover:text-red-600 hover:bg-red-50 rounded-full w-6 h-6 flex items-center justify-center transition-colors"
                            >
                              ×
                            </button>
                          </div>
                        ) : null;
                      })}
                    </div>
                  ) : (
                    <div className="p-4 bg-gray-50 rounded-md border border-dashed border-gray-300 text-center text-gray-500 text-sm">
                      No products selected. Click the button below to add
                      products.
                    </div>
                  )}

                  {/* Search and Add Products Button */}
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">
                      Add more products:
                    </span>
                  </div>
                  <Popover
                    open={productSearchOpen}
                    onOpenChange={setProductSearchOpen}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        className="w-full justify-start"
                      >
                        {isLoadingProducts
                          ? "Loading products..."
                          : "Search and select products to add..."}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput
                          placeholder="Search products..."
                          value={productSearchTerm}
                          onValueChange={setProductSearchTerm}
                        />
                        <CommandList>
                          {isLoadingProducts ? (
                            <div className="py-4 text-center text-sm text-gray-500">
                              Loading products...
                            </div>
                          ) : filteredProducts.length === 0 ? (
                            <CommandEmpty>No products found</CommandEmpty>
                          ) : (
                            <CommandGroup
                              className="overflow-y-auto touch-pan-y [-webkit-overflow-scrolling:touch]"
                              style={{ touchAction: "pan-y" }}
                            >
                              {filteredProducts.map((product) => {
                                const isSelected =
                                  watchSelectedProducts.includes(product._id);
                                return (
                                  <CommandItem
                                    key={product._id}
                                    value={product._id}
                                    onSelect={() => {
                                      toggleProduct(product._id);
                                    }}
                                    disabled={isSelected}
                                    className={
                                      isSelected
                                        ? "opacity-50 cursor-not-allowed"
                                        : "cursor-pointer"
                                    }
                                    style={{ touchAction: " manipulation" }}
                                  >
                                    <div
                                      className={cn(
                                        "mr-3 flex h-4 w-4 items-center justify-center rounded-sm border border-primary shrink-0",
                                        isSelected
                                          ? "bg-primary text-primary-foreground"
                                          : "opacity-50"
                                      )}
                                    >
                                      {isSelected && (
                                        <div className="h-2 w-2 rounded-full bg-current" />
                                      )}
                                    </div>
                                    <img
                                      src={
                                        getFullUrl(product.images?.[0]) ||
                                        "/placeholder.png"
                                      }
                                      alt={product.title}
                                      className="w-8 h-8 rounded object-cover border border-gray-200 mr-2 shrink-0 pointer-events-none"
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).src =
                                          "/placeholder.png";
                                      }}
                                    />
                                    <span
                                      className={
                                        isSelected
                                          ? "line-through text-gray-400"
                                          : ""
                                      }
                                    >
                                      {product.title}
                                    </span>
                                    {isSelected && (
                                      <span className="ml-auto text-xs text-gray-400">
                                        (Added)
                                      </span>
                                    )}
                                  </CommandItem>
                                );
                              })}
                            </CommandGroup>
                          )}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </div>
              )}

              {/* Category Selector */}
              {watchApplicableType === "categories" && (
                <div className="space-y-3 pl-2 border-l-4 border-blue-500">
                  <FormLabel className="text-sm font-medium">
                    Selected Categories ({watchSelectedCategories.length}) *
                  </FormLabel>

                  {/* Selected Categories Tags - Always visible at top */}
                  {watchSelectedCategories.length > 0 ? (
                    <div className="flex flex-wrap gap-2 p-3 bg-blue-50 rounded-md border border-blue-200">
                      {watchSelectedCategories.map((categoryId) => {
                        const category = categories.find(
                          (c) => c._id === categoryId
                        );
                        return category ? (
                          <div
                            key={categoryId}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-blue-700 text-sm font-medium border border-blue-300 shadow-sm"
                          >
                            <ShoppingBag className="h-3 w-3" />
                            <span>{category.title}</span>
                            <button
                              type="button"
                              onClick={() => toggleCategory(categoryId)}
                              className="ml-1 hover:text-red-600 hover:bg-red-50 rounded-full w-5 h-5 flex items-center justify-center transition-colors"
                            >
                              ×
                            </button>
                          </div>
                        ) : null;
                      })}
                    </div>
                  ) : (
                    <div className="p-4 bg-gray-50 rounded-md border border-dashed border-gray-300 text-center text-gray-500 text-sm">
                      No categories selected. Click the button below to add
                      categories.
                    </div>
                  )}

                  {/* Search and Add Categories Button */}
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">
                      Add more categories:
                    </span>
                  </div>
                  <Popover
                    open={categorySearchOpen}
                    onOpenChange={setCategorySearchOpen}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        className="w-full justify-start"
                      >
                        {isLoadingCategories
                          ? "Loading categories..."
                          : "Search and select categories to add..."}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput
                          placeholder="Search categories..."
                          value={categorySearchTerm}
                          onValueChange={setCategorySearchTerm}
                        />
                        <CommandList>
                          {isLoadingCategories ? (
                            <div className="py-4 text-center text-sm text-gray-500">
                              Loading categories...
                            </div>
                          ) : filteredCategories.length === 0 ? (
                            <CommandEmpty>No categories found</CommandEmpty>
                          ) : (
                            <CommandGroup
                              className="max-h-64 overflow-y-auto touch-pan-y [-webkit-overflow-scrolling:touch]"
                              style={{ touchAction: "pan-y" }}
                            >
                              {filteredCategories.map((category) => {
                                const isSelected =
                                  watchSelectedCategories.includes(
                                    category._id
                                  );
                                return (
                                  <CommandItem
                                    key={category._id}
                                    value={category._id}
                                    onSelect={() => {
                                      toggleCategory(category._id);
                                    }}
                                    disabled={isSelected}
                                    className={
                                      isSelected
                                        ? "opacity-50 cursor-not-allowed"
                                        : "cursor-pointer"
                                    }
                                    style={{ touchAction: " manipulation" }}
                                  >
                                    <div
                                      className={cn(
                                        "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary",
                                        isSelected
                                          ? "bg-primary text-primary-foreground"
                                          : "opacity-50"
                                      )}
                                    >
                                      {isSelected && (
                                        <div className="h-2 w-2 rounded-full bg-current" />
                                      )}
                                    </div>
                                    <span
                                      className={
                                        isSelected
                                          ? "line-through text-gray-400"
                                          : ""
                                      }
                                    >
                                      {category.title}
                                    </span>
                                    {category.productCount !== undefined &&
                                      !isSelected && (
                                        <span className="ml-auto text-xs text-gray-500">
                                          {category.productCount} products
                                        </span>
                                      )}
                                    {isSelected && (
                                      <span className="ml-auto text-xs text-gray-400">
                                        (Added)
                                      </span>
                                    )}
                                  </CommandItem>
                                );
                              })}
                            </CommandGroup>
                          )}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </div>
              )}
            </div>

            {/* Exclusions Section */}
            <div className="space-y-4 p-4 bg-orange-50 rounded-lg border border-orange-200">
              <div className="flex items-center gap-2">
                <Ban className="h-5 w-5 text-orange-600" />
                <h3 className="font-semibold text-gray-900">
                  Coupon Exclusions
                </h3>
              </div>
              <p className="text-sm text-gray-600">
                Products in these categories or brands will NOT receive the coupon discount.
              </p>

              {/* Excluded Categories Selector */}
              <div className="space-y-3">
                <FormLabel className="text-sm font-medium flex items-center gap-2">
                  <Tag className="h-4 w-4 text-orange-600" />
                  Excluded Categories ({watchSelectedExcludedCategories.length})
                </FormLabel>

                {watchSelectedExcludedCategories.length > 0 ? (
                  <div className="flex flex-wrap gap-2 p-3 bg-white rounded-md border border-orange-200">
                    {watchSelectedExcludedCategories.map((categoryId) => {
                      const category = categories.find((c) => c._id === categoryId);
                      return category ? (
                        <div
                          key={categoryId}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-orange-100 text-orange-700 text-sm font-medium border border-orange-300 shadow-sm"
                        >
                          <ShoppingBag className="h-3 w-3" />
                          <span>{category.title}</span>
                          <button
                            type="button"
                            onClick={() => toggleExcludedCategory(categoryId)}
                            className="ml-1 hover:text-red-600 hover:bg-red-50 rounded-full w-5 h-5 flex items-center justify-center transition-colors"
                          >
                            ×
                          </button>
                        </div>
                      ) : null;
                    })}
                  </div>
                ) : (
                  <div className="p-3 bg-white rounded-md border border-dashed border-orange-300 text-center text-gray-500 text-sm">
                    No excluded categories. Coupon will apply to all applicable categories.
                  </div>
                )}

                <Popover
                  open={excludedCategorySearchOpen}
                  onOpenChange={setExcludedCategorySearchOpen}
                >
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      className="w-full justify-start"
                    >
                      {isLoadingCategories
                        ? "Loading categories..."
                        : "Search and select categories to exclude..."}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <Command>
                      <CommandInput
                        placeholder="Search categories..."
                        value={excludedCategorySearchTerm}
                        onValueChange={setExcludedCategorySearchTerm}
                      />
                      <CommandList>
                        {isLoadingCategories ? (
                          <div className="py-4 text-center text-sm text-gray-500">
                            Loading categories...
                          </div>
                        ) : filteredExcludedCategories.length === 0 ? (
                          <CommandEmpty>No categories found</CommandEmpty>
                        ) : (
                          <CommandGroup
                            className="max-h-64 overflow-y-auto touch-pan-y [-webkit-overflow-scrolling:touch]"
                            style={{ touchAction: "pan-y" }}
                          >
                            {filteredExcludedCategories.map((category) => {
                              const isSelected = watchSelectedExcludedCategories.includes(category._id);
                              return (
                                <CommandItem
                                  key={category._id}
                                  value={category._id}
                                  onSelect={() => {
                                    toggleExcludedCategory(category._id);
                                  }}
                                  disabled={isSelected}
                                  className={isSelected ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                                  style={{ touchAction: "manipulation" }}
                                >
                                  <div
                                    className={cn(
                                      "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary",
                                      isSelected ? "bg-primary text-primary-foreground" : "opacity-50"
                                    )}
                                  >
                                    {isSelected && (
                                      <div className="h-2 w-2 rounded-full bg-current" />
                                    )}
                                  </div>
                                  <span className={isSelected ? "line-through text-gray-400" : ""}>
                                    {category.title}
                                  </span>
                                  {category.productCount !== undefined && !isSelected && (
                                    <span className="ml-auto text-xs text-gray-500">
                                      {category.productCount} products
                                    </span>
                                  )}
                                  {isSelected && (
                                    <span className="ml-auto text-xs text-gray-400">(Excluded)</span>
                                  )}
                                </CommandItem>
                              );
                            })}
                          </CommandGroup>
                        )}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              {/* Excluded Brands Selector */}
              <div className="space-y-3">
                <FormLabel className="text-sm font-medium flex items-center gap-2">
                  <Tag className="h-4 w-4 text-orange-600" />
                  Excluded Brands ({watchSelectedExcludedBrands.length})
                </FormLabel>

                {watchSelectedExcludedBrands.length > 0 ? (
                  <div className="flex flex-wrap gap-2 p-3 bg-white rounded-md border border-orange-200">
                    {watchSelectedExcludedBrands.map((brandId) => {
                      const brand = brands.find((b) => b._id === brandId);
                      return brand ? (
                        <div
                          key={brandId}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-orange-100 text-orange-700 text-sm font-medium border border-orange-300 shadow-sm"
                        >
                          <Tag className="h-3 w-3" />
                          <span>{brand.title}</span>
                          <button
                            type="button"
                            onClick={() => toggleExcludedBrand(brandId)}
                            className="ml-1 hover:text-red-600 hover:bg-red-50 rounded-full w-5 h-5 flex items-center justify-center transition-colors"
                          >
                            ×
                          </button>
                        </div>
                      ) : null;
                    })}
                  </div>
                ) : (
                  <div className="p-3 bg-white rounded-md border border-dashed border-orange-300 text-center text-gray-500 text-sm">
                    No excluded brands. Coupon will apply to all applicable brands.
                  </div>
                )}

                <Popover
                  open={excludedBrandSearchOpen}
                  onOpenChange={setExcludedBrandSearchOpen}
                >
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      className="w-full justify-start"
                    >
                      {isLoadingBrands
                        ? "Loading brands..."
                        : "Search and select brands to exclude..."}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <Command>
                      <CommandInput
                        placeholder="Search brands..."
                        value={excludedBrandSearchTerm}
                        onValueChange={setExcludedBrandSearchTerm}
                      />
                      <CommandList>
                        {isLoadingBrands ? (
                          <div className="py-4 text-center text-sm text-gray-500">
                            Loading brands...
                          </div>
                        ) : filteredExcludedBrands.length === 0 ? (
                          <CommandEmpty>No brands found</CommandEmpty>
                        ) : (
                          <CommandGroup
                            className="max-h-64 overflow-y-auto touch-pan-y [-webkit-overflow-scrolling:touch]"
                            style={{ touchAction: "pan-y" }}
                          >
                            {filteredExcludedBrands.map((brand) => {
                              const isSelected = watchSelectedExcludedBrands.includes(brand._id);
                              return (
                                <CommandItem
                                  key={brand._id}
                                  value={brand._id}
                                  onSelect={() => {
                                    toggleExcludedBrand(brand._id);
                                  }}
                                  disabled={isSelected}
                                  className={isSelected ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                                  style={{ touchAction: "manipulation" }}
                                >
                                  <div
                                    className={cn(
                                      "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary",
                                      isSelected ? "bg-primary text-primary-foreground" : "opacity-50"
                                    )}
                                  >
                                    {isSelected && (
                                      <div className="h-2 w-2 rounded-full bg-current" />
                                    )}
                                  </div>
                                  <span className={isSelected ? "line-through text-gray-400" : ""}>
                                    {brand.title}
                                  </span>
                                  {isSelected && (
                                    <span className="ml-auto text-xs text-gray-400">(Excluded)</span>
                                  )}
                                </CommandItem>
                              );
                            })}
                          </CommandGroup>
                        )}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
              >
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isSubmitting ? "Updating..." : "Update Coupon"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
