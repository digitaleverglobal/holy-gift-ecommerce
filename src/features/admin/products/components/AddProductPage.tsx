"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import JsBarcode from "jsbarcode";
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
  RefreshCw,
  BarChart3,
  ShoppingCart,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { RichTextEditor } from "../../categories/components/RichTextEditor";
import ProductVariantsManager from "./ProductVariantsManager";
import ProductSelector from "./ProductSelector";
import OfferProductsSelector from "./OfferProductsSelector";
import { createProduct, createComboProduct } from "../lib/api/productService";
import { CreateProductData, ProductOffer } from "../types/products.types";
import { getCategories } from "../../categories/lib/api/categoryService";
import { uploadToSpaces } from "@/lib/uploadToCloud";
import { getBrands } from "../../brands/lib/api/brandService";
import { Category } from "../../categories/lib/api/categoryService";
import { Brand } from "../../brands/types/brands.types";
import {
  Attribute,
  AttributeItem,
} from "../../attributes/types/attribute.types";
import { ProductValidation } from "../validation/product.validation";
import RichTextEditor2 from "@/components/RichTextEditor";
import ProductSearch from "../../purchase/components/ProductSearch";
import { getFullUrl } from "@/lib/uploadToCloud";

type ProductInput = z.infer<typeof ProductValidation.productValidationSchema>;

interface AddProductPageProps {
  attributes: Attribute[];
  attributeItems: AttributeItem[];
}

export default function AddProductPage({
  attributes,
  attributeItems,
}: AddProductPageProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [createdProductId, setCreatedProductId] = useState<string | null>(null);
  const [step, setStep] = useState<"product" | "variants">("product");
  const [files, setFiles] = useState<File[]>([]);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [barcodeValue, setBarcodeValue] = useState("");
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
  const barcodeCanvasRef = useRef<HTMLCanvasElement>(null);

  const form = useForm<ProductInput>({
    resolver: zodResolver(ProductValidation.productValidationSchema),
    defaultValues: {
      title: "",
      subtitle: "",
      category_id: "",
      brand: "",
      status: "active",
      short_description: "",
      long_description: "",
      images: [],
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

  // Auto-generate slug from title
  useEffect(() => {
    if (watchTitle && !form.formState.dirtyFields.slug) {
      const slug = watchTitle
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-+|-+$/g, "");
      form.setValue("slug", slug);
    }
  }, [watchTitle, form]);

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
  const watchBarcode = form.watch("barcode");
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

  // Fetch categories and brands on component mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [categoriesResponse, brandsResponse] = await Promise.all([
          getCategories(),
          getBrands({ page: 1, limit: 100 }),
        ]);
        setCategories(categoriesResponse.data.categories || []);
        setBrands(brandsResponse.data.brands || []);
      } catch (error: any) {
        console.error("Error fetching data:", error);
        toast.error(
          `Failed to load categories and brands: ${
            error.message || "Unknown error"
          }`,
        );
      }
    };
    fetchData();
  }, []);

  // Clean up object URLs when component unmounts
  useEffect(() => {
    return () => {
      files.forEach((file) => URL.revokeObjectURL(URL.createObjectURL(file)));
    };
  }, [files]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files;
    if (selectedFiles) {
      const newFiles = Array.from(selectedFiles).filter((file) =>
        file.type.startsWith("image/"),
      );
      if (selectedFiles.length > newFiles.length) {
        toast.error("Only image files are allowed");
      }
      const totalFiles = files.length + newFiles.length;
      if (totalFiles > 30) {
        toast.error("Maximum 30 images allowed");
        return;
      }
      setFiles((prev) => [...prev, ...newFiles]);
      event.target.value = "";
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => {
      const newFiles = prev.filter((_, i) => i !== index);
      URL.revokeObjectURL(URL.createObjectURL(prev[index]));
      return newFiles;
    });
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

  const handleSubmit = async (data: ProductInput) => {
    setIsLoading(true);

    try {
      // Validate images
      if (files.length === 0) {
        toast.error("Please upload at least one product image");
        return;
      }

      // Validate barcode is present
      if (!data.barcode || data.barcode.trim() === "") {
        toast.error("Please generate a barcode for the product");
        return;
      }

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

      // Create FormData
      const formData = new FormData();

      // Add form fields
      Object.entries(data).forEach(([key, value]) => {
        if (
          value !== undefined &&
          value !== null &&
          value !== "" &&
          key !== "images" &&
          key !== "combo_items"
        ) {
          formData.append(key, value.toString());
        }
      });

      // Explicitly ensure payment_option is included
      if (data.payment_option) {
        formData.set("payment_option", data.payment_option);
      }

      // Add partial_payment_amount only if payment option is partial-payment
      if (
        data.payment_option === "partial-payment" &&
        data.partial_payment_amount
      ) {
        formData.set(
          "partial_payment_amount",
          data.partial_payment_amount.toString(),
        );
      }

      // Add combo items if present
      if (data.type === "combo") {
        if (!data.combo_items || data.combo_items.length === 0) {
          toast.error("Please select at least one product for the combo");
          return;
        }
        formData.append("combo_items", JSON.stringify(data.combo_items));
      }

      // Add offer products if present
      if (offerProducts) {
        formData.append("offer_products", JSON.stringify(offerProducts));
      }

      // Add offer image file if present
      if (offerImageFile) {
        formData.append("offer_image_file", offerImageFile);
      }

      // 🎁 Add product gift if configured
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

      // Add image files
      files.forEach((file, index) => {
        formData.append(`image_file_${index}`, file);
      });
      // Send FormData to API
      setIsUploadingImages(true);
      toast.info("Creating product...");

      const endpoint =
        data.type === "combo"
          ? "/api/admin/products/combos/create-combo"
          : "/api/admin/products";

      const response = await fetch(endpoint, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || "Failed to create product");
      }

      const result = await response.json();
      setIsUploadingImages(false);

      const productId = result.data._id;
      setCreatedProductId(productId);

      toast.success(
        `${
          data.type === "combo" ? "Combo product" : "Product"
        } created successfully!`,
      );

      // Reset form and files
      form.reset();
      setFiles([]);
      setOfferProducts(undefined);
      setOfferImageFile(undefined);
      setStep("variants");
    } catch (error: any) {
      console.error("Error creating product:", error?.response?.data);
      // The axios interceptor already extracts the error message
      toast.error(
        error.message || "Failed to create product. Please try again.",
      );
    } finally {
      setIsLoading(false);
      setIsUploadingImages(false);
    }
  };

  const handleFinish = () => {
    router.push("/admin/product-management/products/all");
  };

  if (step === "variants") {
    return (
      <div className=" mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Add Product Variants</h1>
            <p className="text-muted-foreground">
              Add variants for your product with different attributes
            </p>
          </div>
        </div>

        <ProductVariantsManager
          productId={createdProductId || undefined}
          attributes={attributes}
          attributeItems={attributeItems}
          onVariantsChange={(_variants) => {
            // Optional: Handle variants change
          }}
        />

        <div className="flex justify-between">
          <Button variant="outline" onClick={() => setStep("product")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Product
          </Button>
          <Button onClick={handleFinish}>Finish & Go to Products</Button>
        </div>
      </div>
    );
  }

  return (
    <div className=" mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {createdProductId
              ? "Product Created Successfully"
              : `Add New ${watchType === "combo" ? "Combo " : ""}Product`}
          </h1>
          <p className="text-muted-foreground">
            {createdProductId
              ? "Your product has been created. You can now add variants or finish."
              : watchType === "combo"
                ? "Create a new combo product by bundling multiple products together"
                : "Create a new product for your inventory"}
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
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
                          /> */}
                        <RichTextEditor2
                          content={field.value || ""}
                          onChange={field.onChange}
                        />
                        {/* </FormControl> */}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Product Images *</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <FormLabel>Upload Images (at least 1 required)</FormLabel>
                    <div className="flex gap-2">
                      <Input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleFileChange}
                        className="max-w-sm"
                        id="file-input"
                        disabled={isUploadingImages || isLoading}
                      />
                      <Button
                        type="button"
                        onClick={() =>
                          document.getElementById("file-input")?.click()
                        }
                        size="sm"
                        disabled={isUploadingImages || isLoading}
                      >
                        <Upload className="h-4 w-4" />
                      </Button>
                    </div>
                    {files.length > 0 && (
                      <div className="flex gap-4 flex-wrap">
                        {files.map((file, index) => (
                          <div key={index} className="relative w-32 h-32">
                            <img
                              src={URL.createObjectURL(file)}
                              alt={file.name}
                              className="w-full h-full object-cover rounded-md border"
                            />
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon"
                              className="absolute top-1 right-1 h-6 w-6 rounded-full"
                              onClick={() => removeFile(index)}
                              disabled={isUploadingImages || isLoading}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                    <FormDescription>
                      Upload up to 30 images for the product. At least one image
                      is required.
                    </FormDescription>
                  </div>
                </CardContent>
              </Card>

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
                            <ProductSelector
                              selectedProducts={
                                field.value?.map((item) => item.product_id) ||
                                []
                              }
                              onSelectionChange={(productIds) => {
                                field.onChange(
                                  productIds.map((id) => ({ product_id: id })),
                                );
                              }}
                              excludeId={createdProductId || undefined}
                            />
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
                excludeId={createdProductId || undefined}
                onImageFileChange={setOfferImageFile}
              />

              <Card>
                <CardContent className="pt-4">
                  <div className="space-y-4 grid sm:grid-cols-2 gap-4">
                    {!createdProductId ? (
                      <>
                        <Button
                          type="button"
                          variant="destructive"
                          className="w-full"
                          asChild
                          disabled={isLoading || isUploadingImages}
                        >
                          <Link href="/admin/product-management/products/all">
                            Cancel
                          </Link>
                        </Button>
                        <Button
                          type="submit"
                          className="w-full"
                          disabled={isLoading || isUploadingImages}
                        >
                          {isLoading || isUploadingImages ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <Save className="mr-2 h-4 w-4" />
                          )}
                          {isLoading || isUploadingImages
                            ? "Processing..."
                            : `Create ${
                                watchType === "combo" ? "Combo " : ""
                              }Product`}
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          type="button"
                          className="w-full"
                          onClick={() => setStep("variants")}
                          disabled={isLoading || isUploadingImages}
                        >
                          <Package className="mr-2 h-4 w-4" />
                          Add Variants
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full"
                          onClick={handleFinish}
                          disabled={isLoading || isUploadingImages}
                        >
                          Finish & Go to Products
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="bg-slate-50">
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
                            {categories.map((category) => (
                              <SelectItem
                                key={category._id}
                                value={category._id}
                              >
                                {category.title}
                              </SelectItem>
                            ))}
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
                        <FormLabel>Brand</FormLabel>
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
                            {brands.map((brand) => (
                              <SelectItem key={brand._id} value={brand._id}>
                                {brand.title}
                              </SelectItem>
                            ))}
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
                            <SelectItem value="raw-material">
                              Raw Material
                            </SelectItem>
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

              <Card className="bg-slate-50">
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
                  <div className="grid gap-4 sm:grid-cols-2 items-start">
                    <FormField
                      control={form.control}
                      name="regular_price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Regular Price * (৳)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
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
                          <FormLabel>Special Price (৳)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="0.00"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 items-start">
                    <FormField
                      control={form.control}
                      name="delivery_charge_inside_dhaka"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Delivery Charge — Inside Dhaka (৳)</FormLabel>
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
                            defaultValue={field.value}
                            className="flex flex-col space-y-2"
                          >
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="no-payment" />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                No Payment - COD only, customer pays on delivery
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
                  {form.watch("payment_option") === "partial-payment" && (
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
                  <div className="grid gap-4 ">
                    <FormField
                      control={form.control}
                      name="barcode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <BarChart3 className="h-4 w-4" />
                            Barcode *
                          </FormLabel>
                          <div className="space-y-3">
                            <div className="flex gap-2">
                              <FormControl>
                                <Input
                                  type="text"
                                  placeholder="Barcode required - Click generate to create"
                                  {...field}
                                  readOnly
                                  className="bg-gray-50 cursor-not-allowed"
                                />
                              </FormControl>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={generateBarcode}
                                disabled={!watchTitle}
                                className="whitespace-nowrap"
                              >
                                <RefreshCw className="h-4 w-4 mr-1" />
                                Generate
                              </Button>
                            </div>

                            {/* Barcode Preview */}
                            {barcodeValue && (
                              <div className="bg-gray-50 border rounded-lg p-3">
                                <p className="text-sm font-medium text-gray-700 mb-2">
                                  Barcode Preview:
                                </p>
                                <div className="flex justify-center bg-white p-2 rounded border">
                                  <canvas
                                    ref={barcodeCanvasRef}
                                    className="max-w-full"
                                  />
                                </div>
                              </div>
                            )}

                            <FormDescription>
                              Barcode is required and auto-generated. Click
                              generate to create a unique barcode based on the
                              product title.
                            </FormDescription>
                          </div>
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
                            <Input
                              type="number"
                              min="0"
                              step="0.1"
                              placeholder="0"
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

                      {giftVariantOptions.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-sm font-medium">
                            Giftable variants{" "}
                            <span className="text-red-500">*</span>
                          </span>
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
                          <span className="text-sm font-medium">
                            Gift Price (৳){" "}
                            <span className="text-red-500">*</span>
                          </span>
                          <Input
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
                          <span className="text-sm font-medium">
                            Buy Quantity (X)
                          </span>
                          <Input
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
                          <span className="text-sm font-medium">
                            Gift Quantity (Y)
                          </span>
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
                        {parseInt(giftProduct.required_quantity, 10) || 1} of
                        this product, they get{" "}
                        {parseInt(giftProduct.gift_quantity, 10) || 1} gift
                        unit(s) at the gift price.
                      </p>
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <Package className="mx-auto h-10 w-10 text-gray-400 mb-3" />
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        No gift product selected
                      </p>
                      <p className="text-xs text-gray-400 dark:text-gray-500">
                        Optional: a bonus product added with this product
                        (product pages + cart checkout) at a special price.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </Form>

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
