"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  ArrowLeft,
  Save,
  Package,
  Loader2,
  Upload,
  X,
  ShoppingCart,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import ProductSearch from "../../purchase/components/ProductSearch";
import JsBarcode from "jsbarcode";
import { RichTextEditor } from "../../categories/components/RichTextEditor";
import ProductVariantsManager from "./ProductVariantsManager";
import ProductSelector from "./ProductSelector";
import OfferProductsSelector from "./OfferProductsSelector";
import {
  getProduct,
  updateProduct,
  getProductCombos,
  createComboItem,
  deleteComboItem,
  checkProductUsedInOffer,
} from "../lib/api/productService";
import {
  Product,
  UpdateProductData,
  ProductOffer,
} from "../types/products.types";
import {
  getCategories,
  Category,
} from "../../categories/lib/api/categoryService";
import { getBrands } from "../../brands/lib/api/brandService";
import { Brand } from "../../brands/types/brands.types";
import {
  Attribute,
  AttributeItem,
} from "../../attributes/types/attribute.types";
import { ProductValidation } from "../validation/product.validation";
import { getFullUrl } from "@/lib/uploadToCloud";
import RichTextEditor2 from "@/components/RichTextEditor";

type ProductInput = z.infer<typeof ProductValidation.productValidationSchema>;
type ProductFormInput = Omit<ProductInput, "images">;

interface EditProductPageProps {
  attributes: Attribute[];
  attributeItems: AttributeItem[];
}

export default function EditProductPage({
  attributes,
  attributeItems,
}: EditProductPageProps) {
  const params = useParams();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingData, setIsFetchingData] = useState(true);
  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [comboItems, setComboItems] = useState<{ product_id: string }[]>([]);
  const [loadingComboItems, setLoadingComboItems] = useState(false);
  const [barcodeValue, setBarcodeValue] = useState("");
  const barcodeCanvasRef = useRef<HTMLCanvasElement>(null);
  const [newImageFiles, setNewImageFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [offerProducts, setOfferProducts] = useState<ProductOffer | undefined>(
    undefined,
  );
  const [offerImageFile, setOfferImageFile] = useState<File | undefined>(
    undefined,
  );
  // 🎁 Optional product gift — admin picks the gift product + giftable
  // variants + one price and a buy-X-get-Y rule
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

  const form = useForm<ProductFormInput>({
    resolver: zodResolver(
      ProductValidation.productValidationSchema.omit({ images: true }),
    ),
    defaultValues: {
      title: "",
      subtitle: "",
      category_id: "",
      brand: "",
      status: "active",
      short_description: "",
      long_description: "",
      slug: "",
      // SKU: "",
      regular_price: "",
      special_price: "",
      barcode: "",
      shipping_weight: "",
      type: "single",
      payment_option: "no-payment",
      partial_payment_amount: "",
      is_add_to_cart: false,
      free_delivery_eligible: false,
      delivery_charge_inside_dhaka: "",
      delivery_charge_outside_dhaka: "",
      combo_items: [],
    },
  });

  const watchTitle = form.watch("title");
  const watchType = form.watch("type");
  const watchBarcode = form.watch("barcode");
  const watchPaymentOption = form.watch("payment_option");

  // Auto-generate slug from title, only for a product saved without one.
  // An existing slug is kept: rewriting it would break the product's URL, and
  // a non-English title generates an empty slug that fails validation.
  useEffect(() => {
    if (!product || product.slug) return;
    if (watchTitle && !form.formState.dirtyFields.slug) {
      const slug = watchTitle
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim();
      if (slug) form.setValue("slug", slug);
    }
  }, [watchTitle, form, product]);

  // Generate barcode based on title and current timestamp
  const generateBarcode = () => {
    const timestamp = Date.now().toString();
    const titlePart = watchTitle
      .replace(/[^a-zA-Z0-9]/g, "")
      .substring(0, 6)
      .toUpperCase();
    const randomPart = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, "0");
    const generatedBarcode = `${titlePart}${timestamp.substring(
      -6,
    )}${randomPart}`;

    form.setValue("barcode", generatedBarcode);
    setBarcodeValue(generatedBarcode);
    return generatedBarcode;
  };

  // Watch barcode field changes and update barcode preview
  useEffect(() => {
    if (watchBarcode && barcodeCanvasRef.current) {
      try {
        JsBarcode(barcodeCanvasRef.current, watchBarcode, {
          format: "CODE128",
          width: 2,
          height: 50,
          displayValue: true,
          fontSize: 12,
          textMargin: 2,
          background: "#ffffff",
          lineColor: "#000000",
        });
        setBarcodeValue(watchBarcode);
      } catch (error) {
        console.error("Error generating barcode:", error);
        // Clear canvas if barcode is invalid
        const canvas = barcodeCanvasRef.current;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      }
    }
  }, [watchBarcode]);

  // Fetch combo items if product is a combo type
  const fetchComboItems = async (
    productId: string,
  ): Promise<{ product_id: string }[]> => {
    if (!productId) return [];

    setLoadingComboItems(true);
    try {
      const response = await getProductCombos(productId);
      const items = response.data.combo_items || [];
      const comboItemsData = items.map((item: any) => ({
        product_id: item.product_id._id || item.product_id,
      }));
      setComboItems(comboItemsData);
      return comboItemsData;
    } catch (error) {
      console.error("Error fetching combo items:", error);
      return [];
    } finally {
      setLoadingComboItems(false);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (!params || !params.id) {
          setIsFetchingData(false);
          return;
        }

        setIsFetchingData(true);

        // Fetch product, categories, and brands in parallel
        const [productResponse, categoriesResponse, brandsResponse] =
          await Promise.all([
            getProduct(params.id as string),
            getCategories(),
            getBrands(),
          ]);

        const foundProduct = productResponse.data;
        const categoriesData = categoriesResponse.data.categories || [];
        const brandsData = brandsResponse.data.brands || [];

        if (foundProduct) {
          setProduct(foundProduct);
          setCategories(categoriesData);
          setBrands(brandsData);

          const productImages = foundProduct.images || [];
          setExistingImages(productImages);

          // Fetch combo items if it's a combo product
          let fetchedComboItems: { product_id: string }[] = [];
          if (foundProduct.type === "combo") {
            fetchedComboItems = await fetchComboItems(foundProduct._id);
          }

          // Set offer products if exists
          if (foundProduct.offer_products) {
            setOfferProducts(foundProduct.offer_products);
          }

          // Update form with product data
          form.reset({
            title: foundProduct.title,
            subtitle: foundProduct.subtitle || "",
            category_id:
              typeof foundProduct.category_id === "object" &&
              foundProduct.category_id !== null
                ? foundProduct.category_id._id
                : foundProduct.category_id || "",
            brand:
              typeof foundProduct.brand === "object" &&
              foundProduct.brand !== null
                ? foundProduct.brand._id
                : foundProduct.brand || "",
            status: foundProduct.status,
            short_description: foundProduct.short_description || "",
            long_description: foundProduct.long_description || "",
            slug: foundProduct.slug,
            // SKU: foundProduct.SKU,
            regular_price: foundProduct.regular_price.toString(),
            special_price: foundProduct.special_price
              ? foundProduct.special_price.toString()
              : "",
            barcode: foundProduct.barcode?.toString() || "",
            shipping_weight: foundProduct.shipping_weight?.toString() || "",
            type: foundProduct.type || "single",
            payment_option: foundProduct.payment_option || "no-payment",
            partial_payment_amount:
              foundProduct.partial_payment_amount?.toString() || "",
            is_add_to_cart: foundProduct.is_add_to_cart || false,
            free_delivery_eligible: foundProduct.free_delivery_eligible || false,
            delivery_charge_inside_dhaka:
              foundProduct.delivery_charge_inside_dhaka?.toString() ?? "",
            delivery_charge_outside_dhaka:
              foundProduct.delivery_charge_outside_dhaka?.toString() ?? "",
            combo_items: fetchedComboItems,
          });
        } else {
          toast.error("Product not found");
          router.push("/admin/product-management/products/all");
        }
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error("Failed to load data");
        router.push("/admin/product-management/products/all");
      } finally {
        setIsFetchingData(false);
      }
    };

    fetchData();
  }, [params, router]);

  // Helper function to update combo items
  const updateComboItems = async (
    data: ProductFormInput,
    productId: string,
  ) => {
    try {
      // Get current combo items
      const currentResponse = await getProductCombos(productId);
      const currentComboItems = currentResponse.data.combo_items || [];

      // Get new combo items from form
      const newComboItems = data.combo_items || [];

      // Get current product IDs
      const currentProductIds = currentComboItems.map(
        (item: any) => item.product_id._id || item.product_id,
      );

      // Get new product IDs
      const newProductIds = newComboItems.map((item) => item.product_id);

      // Find items to remove (in current but not in new)
      const itemsToRemove = currentComboItems.filter((item: any) => {
        const productIdStr = item.product_id._id || item.product_id;
        return !newProductIds.includes(productIdStr);
      });

      // Find items to add (in new but not in current)
      const itemsToAdd = newProductIds.filter(
        (productId) => !currentProductIds.includes(productId),
      );

      // Remove items
      for (const item of itemsToRemove) {
        try {
          await deleteComboItem(item._id);
        } catch (error) {
          console.error(`Failed to delete combo item ${item._id}:`, error);
        }
      }

      // Add new items
      for (const productIdToAdd of itemsToAdd) {
        try {
          await createComboItem({
            combo_product_id: productId, // The current product is the combo
            product_id: productIdToAdd, // The product to add to the combo
          });
        } catch (error) {
          console.error(
            `Failed to create combo item for product ${productIdToAdd}:`,
            error,
          );
        }
      }
    } catch (error) {
      console.error("Error updating combo items:", error);
      // Don't throw here, let the main update succeed
      toast.error("Failed to update some combo items");
    }
  };

  // 🎁 Load all variants of the gift product for the giftable checklist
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

  // 🎁 Load an existing gift config into state
  useEffect(() => {
    const gift = (product as any)?.gift_product;
    if (!gift) return;
    const giftProductId = String(
      gift.product_id?._id ?? gift.product_id ?? "",
    );
    const variantIds = (Array.isArray(gift.variant_ids)
      ? gift.variant_ids
      : []
    )
      .map((v: any) => String(v?._id ?? v))
      .filter((id: string) => id && id !== "undefined");
    if (!giftProductId || variantIds.length === 0) return;
    const populated =
      typeof gift.product_id === "object" ? gift.product_id : null;
    setGiftProduct({
      product_id: giftProductId,
      title: populated?.title || "Gift product",
      image: populated?.images?.[0] || "",
      variant_ids: variantIds,
      price: String(gift.price ?? ""),
      required_quantity: String(gift.required_quantity ?? 1),
      gift_quantity: String(gift.gift_quantity ?? 1),
    });
    fetchGiftVariantOptions(giftProductId)
      .then(setGiftVariantOptions)
      .catch(() => setGiftVariantOptions([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product]);

  const handleGiftProductSelect = async (product: any) => {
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

  const handleSubmit = async (data: ProductFormInput) => {
    if (!params || !params.id) {
      toast.error("Product ID is missing");
      return;
    }

    // Check if trying to deactivate and product is used as offer product
    if (data.status === "inactive" && product?.status === "active") {
      try {
        const productId = Array.isArray(params.id) ? params.id[0] : params.id;
        const checkResponse = await checkProductUsedInOffer(productId);
        if (
          checkResponse.success &&
          checkResponse.data.products.length > 0
        ) {
          const usingProducts = checkResponse.data.products;
          const productList = usingProducts
            .map((p) => `"${p.title}"`)
            .join(", ");
          toast.error(
            `Cannot deactivate! This product is used as an offer product in: ${productList}`
          );
          return;
        }
      } catch (error) {
        console.error("Error checking offer product usage:", error);
        // If check fails, allow the operation but log the error
      }
    }

    setIsLoading(true);

    // 🎁 Validate the gift product if configured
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

    try {
      // Create FormData
      const formData = new FormData();

      // Add all form fields
      formData.append("title", data.title);
      formData.append("category_id", data.category_id);
      if (data.brand) formData.append("brand", data.brand);
      if (data.subtitle) formData.append("subtitle", data.subtitle);
      if (data.short_description)
        formData.append("short_description", data.short_description);
      if (data.long_description)
        formData.append("long_description", data.long_description);
      formData.append("slug", data.slug);
      formData.append("regular_price", data.regular_price);
      if (data.special_price)
        formData.append("special_price", data.special_price);
      if (data.barcode) formData.append("barcode", data.barcode);
      if (data.shipping_weight)
        formData.append("shipping_weight", data.shipping_weight);
      formData.append("status", data.status);
      formData.append("type", data.type);
      if (data.payment_option)
        formData.append("payment_option", data.payment_option);
      if (
        data.payment_option === "partial-payment" &&
        data.partial_payment_amount
      )
        formData.append("partial_payment_amount", data.partial_payment_amount);
      formData.append("is_add_to_cart", data.is_add_to_cart ? "true" : "false");
      formData.append(
        "free_delivery_eligible",
        data.free_delivery_eligible ? "true" : "false",
      );
      // Always send the delivery charges — an empty value clears the
      // product override so the global charge applies again.
      formData.append(
        "delivery_charge_inside_dhaka",
        data.delivery_charge_inside_dhaka ?? "",
      );
      formData.append(
        "delivery_charge_outside_dhaka",
        data.delivery_charge_outside_dhaka ?? "",
      );
      // 🎁 Product gift — always send (null clears an existing gift)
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

      // Add existing images to keep
      formData.append("keepExistingImages", JSON.stringify(existingImages));

      // Add new image files
      newImageFiles.forEach((file, index) => {
        formData.append(`image_file_${index}`, file);
      });

      // Add combo items if applicable
      if (data.type === "combo" && data.combo_items) {
        formData.append("combo_items", JSON.stringify(data.combo_items));
      }

      // Add offer products if present
      if (offerProducts) {
        formData.append("offer_products", JSON.stringify(offerProducts));
      } else {
        // Explicitly remove offer_products if cleared
        formData.append("offer_products", JSON.stringify(null));
      }

      // Add offer image file if present
      if (offerImageFile) {
        formData.append("offer_image_file", offerImageFile);
      }

      // Send FormData to API
      const response = await fetch(`/api/admin/products/${params.id}`, {
        method: "PUT",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || "Failed to update product");
      }

      // Handle combo items updates if this is a combo product
      if (data.type === "combo" && product) {
        await updateComboItems(data, product._id);
      }

      toast.success("Product updated successfully");
      router.push(`/admin/product-management/products/all`);
    } catch (error) {
      console.error("Error updating product:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to update product",
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetchingData || !product) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center space-y-2">
            <Package className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">Loading product data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className=" mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Edit Product
          </h1>
          <p className="text-muted-foreground">
            Update product information and settings
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Basic Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Product Title *</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter product title"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="subtitle"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Subtitle</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter product subtitle"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="short_description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Short Description</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Brief description of the product"
                            rows={3}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="long_description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Long Description</FormLabel>
                        {/* <FormControl>
                          <RichTextEditor
                            value={field.value || ""}
                            onChange={field.onChange}
                            placeholder="Detailed product description with formatting..."
                          />
                        </FormControl> */}
                        <RichTextEditor2
                          content={field.value || ""}
                          onChange={field.onChange}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Product Images */}
              <Card>
                <CardHeader>
                  <CardTitle>Product Images</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Existing Images */}
                    {existingImages.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium mb-2">
                          Current Images
                        </h4>
                        <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                          {existingImages.map((image, index) => (
                            <div key={index} className="relative group">
                              <img
                                src={getFullUrl(`${image}`)}
                                alt={`Product ${index + 1}`}
                                className="w-full aspect-square object-cover rounded-lg"
                              />
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => {
                                  const newExisting = existingImages.filter(
                                    (_, i) => i !== index,
                                  );
                                  setExistingImages(newExisting);
                                }}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                              {index === 0 && (
                                <div className="absolute bottom-1 left-1 bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded">
                                  Main
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* New Images */}
                    {newImageFiles.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium mb-2">New Images</h4>
                        <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                          {newImageFiles.map((file, index) => (
                            <div key={index} className="relative group">
                              <img
                                src={URL.createObjectURL(file)}
                                alt={`New ${index + 1}`}
                                className="w-full aspect-square object-cover rounded-lg"
                              />
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => {
                                  setNewImageFiles(
                                    newImageFiles.filter((_, i) => i !== index),
                                  );
                                }}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Upload Button */}
                    <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6">
                      <div className="text-center">
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) => {
                            const files = Array.from(e.target.files || []);
                            setNewImageFiles([...newImageFiles, ...files]);
                          }}
                          className="hidden"
                          id="product-images-edit"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() =>
                            document
                              .getElementById("product-images-edit")
                              ?.click()
                          }
                        >
                          <Upload className="mr-2 h-4 w-4" />
                          Add More Images
                        </Button>
                        <p className="text-xs text-muted-foreground mt-2">
                          Total: {existingImages.length + newImageFiles.length}{" "}
                          images
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Combo Products Selection */}
              {watchType === "combo" && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Package className="h-5 w-5" />
                      Combo Products
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Select the products that will be included in this combo
                      package. Only active single products can be added to
                      combos.
                    </p>
                  </CardHeader>
                  <CardContent>
                    <FormField
                      control={form.control}
                      name="combo_items"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            {loadingComboItems ? (
                              <div className="flex items-center justify-center py-8">
                                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                                <span className="text-sm">
                                  Loading combo items...
                                </span>
                              </div>
                            ) : (
                              <ProductSelector
                                selectedProducts={
                                  field.value?.map((item) => item.product_id) ||
                                  []
                                }
                                onSelectionChange={(productIds) => {
                                  field.onChange(
                                    productIds.map((id) => ({
                                      product_id: id,
                                    })),
                                  );
                                }}
                                excludeId={product?._id}
                              />
                            )}
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              )}

              {/* Offer Products Section - Optional */}
              <OfferProductsSelector
                value={offerProducts}
                onChange={setOfferProducts}
                excludeId={product?._id}
                onImageFileChange={setOfferImageFile}
              />

              {/* Pricing */}
              <Card>
                <CardHeader>
                  <CardTitle>Pricing & Inventory</CardTitle>
                  {watchType === "combo" && (
                    <p className="text-sm text-muted-foreground">
                      Set the combo price. This will be the total price for all
                      included products.
                    </p>
                  )}
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <FormField
                      control={form.control}
                      name="regular_price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Regular Price * ($)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="special_price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Special Price ($)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="shipping_weight"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Weight (g)</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="0" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="delivery_charge_inside_dhaka"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Delivery Charge — Inside Dhaka (৳)
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="Global charge"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Leave empty to use the global shipping charge. At
                            checkout the highest charge (this product vs
                            global) applies.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="delivery_charge_outside_dhaka"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Delivery Charge — Outside Dhaka (৳)
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="Global charge"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Leave empty to use the global shipping charge. At
                            checkout the highest charge (this product vs
                            global) applies.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="payment_option"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel>Payment Option</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="flex flex-col space-y-2"
                          >
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="no-payment" />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                No Payment - Free product or in-store payment
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="full-payment" />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                Full Payment - Customer pays full amount
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="partial-payment" />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                Partial Payment - Customer can pay partial
                                amount
                              </FormLabel>
                            </FormItem>
                          </RadioGroup>
                        </FormControl>
                        <FormDescription>
                          Select the payment method for this product
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {watchPaymentOption === "partial-payment" && (
                    <FormField
                      control={form.control}
                      name="partial_payment_amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Partial Payment Amount * (৳)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="Enter partial payment amount"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            The amount customer needs to pay as advance/partial
                            payment
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  <FormField
                    control={form.control}
                    name="slug"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>URL Slug</FormLabel>
                        <FormControl>
                          <Input placeholder="product-url-slug" {...field} />
                        </FormControl>
                        <FormDescription>
                          Auto-generated from title but can be edited
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Category & Brand */}
              <Card>
                <CardHeader>
                  <CardTitle>Organization</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="category_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category *</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="cursor-pointer w-full">
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {categories.length > 0 ? (
                              categories.map((category) => (
                                <SelectItem
                                  key={category._id}
                                  value={category._id}
                                >
                                  {category.title}
                                </SelectItem>
                              ))
                            ) : (
                              <SelectItem value="no-categories" disabled>
                                No categories available
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="brand"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Brand *</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="cursor-pointer w-full">
                              <SelectValue placeholder="Select brand" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {brands.length > 0 ? (
                              brands.map((brand) => (
                                <SelectItem key={brand._id} value={brand._id}>
                                  {brand.title}
                                </SelectItem>
                              ))
                            ) : (
                              <SelectItem value="no-brands" disabled>
                                No brands available
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Product Type</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="cursor-pointer w-full">
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="single">
                              Single Product
                            </SelectItem>
                            <SelectItem value="combo">Combo Product</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          {field.value === "combo"
                            ? "A combo product contains multiple single products bundled together"
                            : "A single standalone product"}
                        </FormDescription>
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
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="cursor-pointer w-full">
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
                    name="is_add_to_cart"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="flex items-center gap-2">
                            <ShoppingCart className="h-4 w-4" />
                            Enable Add to Cart
                          </FormLabel>
                          <FormDescription>
                            Show &quot;Add to Cart&quot; button on product cards
                            for this product
                          </FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="free_delivery_eligible"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Free delivery eligible</FormLabel>
                          <FormDescription>
                            Buying this product waives the delivery charge for the whole order. This is separate from customer gift offers.
                          </FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Actions */}
              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <Button
                      type="submit"
                      className="w-full cursor-pointer"
                      disabled={isLoading}
                    >
                      {isLoading && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      <Save className="mr-2 h-4 w-4" />
                      {isLoading ? "Updating..." : "Update Product"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full cursor-pointer"
                      asChild
                    >
                      <Link href="/admin/product-management/products/all">
                        Cancel
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </Form>

      {/* 🎁 Gift Product (Bonus) */}
      <Card className="border-2 border-amber-100 dark:border-amber-900">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Package className="h-5 w-5 text-amber-600" />
              Gift Product (Bonus)
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowGiftSearch(true)}
            >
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
                    <p className="font-medium text-sm">{giftProduct.title}</p>
                    <p className="text-xs text-gray-500">
                      {giftProduct.variant_ids.length} giftable variant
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

              {giftVariantOptions.length > 0 && (
                <div className="space-y-2">
                  <span className="text-sm font-medium">
                    Giftable variants <span className="text-red-500">*</span>
                  </span>
                  <p className="text-xs text-muted-foreground">
                    Select which variants (e.g. M / XL / XXL) the customer can
                    choose from.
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
                  <span className="text-sm font-medium">
                    Gift Price (৳) <span className="text-red-500">*</span>
                  </span>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={giftProduct.price}
                    onChange={(e) =>
                      setGiftProduct((prev) =>
                        prev ? { ...prev, price: e.target.value } : prev,
                      )
                    }
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-sm font-medium">Buy Quantity (X)</span>
                  <Input
                    type="number"
                    min="1"
                    value={giftProduct.required_quantity}
                    onChange={(e) =>
                      setGiftProduct((prev) =>
                        prev
                          ? { ...prev, required_quantity: e.target.value }
                          : prev,
                      )
                    }
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-sm font-medium">Gift Quantity (Y)</span>
                  <Input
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
                {parseInt(giftProduct.required_quantity, 10) || 1} of this
                product, they get{" "}
                {parseInt(giftProduct.gift_quantity, 10) || 1} gift unit(s) at
                the gift price.
              </p>
            </div>
          ) : (
            <div className="text-center py-6">
              <Package className="mx-auto h-10 w-10 text-gray-400 mb-3" />
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No gift product selected
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500">
                Optional: a bonus product added with this product (product
                pages + cart checkout) at a special price.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Product Variants Management */}
      {product && (
        <ProductVariantsManager
          productId={product._id}
          attributes={attributes}
          attributeItems={attributeItems}
          onVariantsChange={(variants) => {
            // Optional: Handle variants change
          }}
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
