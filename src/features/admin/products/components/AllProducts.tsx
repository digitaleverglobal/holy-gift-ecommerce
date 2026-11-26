"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Plus,
  Search,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Printer,
  Package,
  Filter,
  Grid3X3,
  List,
} from "lucide-react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";
import { useDebounce } from "@/hook/useDebounce";
import { BarcodeGeneratorModalEnhanced } from "./BarcodeGeneratorModalEnhanced";
import { ProductDetailsModalWrapper } from "./ProductDetailsModalWrapper";
import {
  deleteProduct,
  toggleProductStatus,
  getProductVariants,
  checkProductUsedInOffer,
} from "../lib/api/productService";
import { Product } from "../types/products.types";
import {
  Attribute,
  AttributeItem,
} from "../../attributes/types/attribute.types";
import { getFullUrl } from "@/lib/uploadToCloud";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";

const filterSchema = z.object({
  search: z.string(),
  status: z.enum(["all", "active", "inactive"]),
  category_id: z.enum(["all", "cat_1", "cat_2", "cat_3", "cat_4"]),
  brand: z.enum(["all", "brand_1", "brand_2", "brand_3", "brand_4"]),
  type: z.enum(["all", "single", "combo"]),
});

type FilterFormValues = z.infer<typeof filterSchema>;

interface AllProductsProps {
  initialProducts: Product[];
  attributes: Attribute[];
  attributeItems: AttributeItem[];
  searchParams?: {
    search?: string;
    status?: string;
    category_id?: string;
    brand?: string;
    type?: string;
    page?: string;
  };
}

export function AllProducts({
  initialProducts,
  attributes: _attributes,
  attributeItems: _attributeItems,
  searchParams,
}: AllProductsProps) {
  const router = useRouter();
  const searchParamsHook = useSearchParams();
  const [products, setProducts] = useState<Product[]>(initialProducts);

  // Dialog states
  const [deleteProductId, setDeleteProductId] = useState<string | null>(null);
  const [barcodeProduct, setBarcodeProduct] = useState<Product | null>(null);
  const [barcodeVariants, setBarcodeVariants] = useState<any[]>([]);
  const [viewProduct, setViewProduct] = useState<Product | null>(null);

  // View state
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");

  const form = useForm<FilterFormValues>({
    resolver: zodResolver(filterSchema),
    defaultValues: {
      search: searchParams?.search || "",
      status: (searchParams?.status as any) || "all",
      category_id: (searchParams?.category_id as any) || "all",
      brand: (searchParams?.brand as any) || "all",
      type: (searchParams?.type as any) || "all",
    },
    mode: "onChange",
  });

  const searchValue = form.watch("search");
  const statusValue = form.watch("status");
  const categoryValue = form.watch("category_id");
  const brandValue = form.watch("brand");
  const typeValue = form.watch("type");

  const debouncedSearchTerm = useDebounce(searchValue ?? "", 300);

  // Client-side filtering
  const filteredProducts = useMemo(() => {
    if (
      !debouncedSearchTerm &&
      statusValue === "all" &&
      categoryValue === "all" &&
      brandValue === "all" &&
      typeValue === "all"
    ) {
      return products;
    }

    return products.filter((product) => {
      const searchLower = debouncedSearchTerm.toLowerCase();
      const matchesSearch =
        !debouncedSearchTerm ||
        (product.title && product.title.toLowerCase().includes(searchLower)) ||
        (product.SKU && product.SKU.toLowerCase().includes(searchLower)) ||
        (product.short_description &&
          product.short_description.toLowerCase().includes(searchLower));

      const matchesStatus =
        statusValue === "all" || product.status === statusValue;
      const matchesCategory =
        categoryValue === "all" || product.category_id === categoryValue;
      const matchesBrand = brandValue === "all" || product.brand === brandValue;
      const matchesType = typeValue === "all" || product.type === typeValue;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesCategory &&
        matchesBrand &&
        matchesType
      );
    });
  }, [
    products,
    debouncedSearchTerm,
    statusValue,
    categoryValue,
    brandValue,
    typeValue,
  ]);

  const handleOpenBarcodeModal = async (product: Product) => {
    setBarcodeProduct(product);
    try {
      const response = await getProductVariants(product._id);
      setBarcodeVariants(response.data.variants || []);
    } catch (error) {
      console.error("Error fetching variants:", error);
      setBarcodeVariants([]);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteProduct(productId);
      setProducts((prev) => prev.filter((p) => p._id !== productId));
      setDeleteProductId(null);

      // Close modal if the deleted product is currently being viewed
      if (viewProduct && viewProduct._id === productId) {
        setViewProduct(null);
      }

      toast.success("Product deleted successfully");
    } catch (error) {
      console.error("Error deleting product:", error);
      toast.error((error as Error)?.message || "Failed to delete product");
    }
  };

  const handleToggleStatus = async (product: Product) => {
    const originalProducts = [...products];
    const newStatus: "active" | "inactive" =
      product.status === "active" ? "inactive" : "active";

    // Check if trying to deactivate and product is used as offer product
    if (newStatus === "inactive") {
      try {
        const checkResponse = await checkProductUsedInOffer(product._id);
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

    const updatedProduct: Product = { ...product, status: newStatus };

    // Optimistic update for products list
    setProducts((prev) =>
      prev.map((p) => (p._id === product._id ? updatedProduct : p))
    );

    // Update viewProduct if it's the same product
    if (viewProduct && viewProduct._id === product._id) {
      setViewProduct(updatedProduct);
    }

    try {
      await toggleProductStatus(product._id, newStatus);
      toast.success(
        `Product ${
          newStatus === "active" ? "activated" : "deactivated"
        } successfully`
      );
    } catch (error) {
      console.error("Error toggling product status:", error);
      setProducts(originalProducts);
      // Revert viewProduct on error
      if (viewProduct && viewProduct._id === product._id) {
        setViewProduct(product);
      }
      toast.error(
        (error as Error)?.message || "Failed to update product status"
      );
    }
  };

  // const formatPrice = (price: number) => {
  //   return new Intl.NumberFormat("en-BD", {
  //     style: "currency",
  //     currency: "BDT",
  //     minimumFractionDigits: 2,
  //   }).format(price);
  // };

  const updateSearchParams = (key: string, value: string) => {
    const params = new URLSearchParams(searchParamsHook);
    if (value === "all" || value === "") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    router.push(`/admin/product-management/products/all?${params.toString()}`);
  };

  return (
    <>
      {/* Search and Filter */}
      <Card>
        <div className="px-6">
          <Form {...form}>
            <form
              className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
              noValidate
            >
              <div className="flex items-center space-x-2 flex-1">
                <Search className="h-4 w-4 text-muted-foreground" />
                <FormField
                  control={form.control}
                  name="search"
                  render={({ field }) => (
                    <FormItem className="w-full max-w-2xl">
                      <FormControl>
                        <Input
                          placeholder="Search products by name, SKU, or description..."
                          {...field}
                          className="max-w-2xl"
                          onChange={(e) => {
                            field.onChange(e);
                            updateSearchParams("search", e.target.value);
                          }}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              <div className="flex gap-2">
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <Select
                        value={field.value}
                        onValueChange={(value) => {
                          field.onChange(value);
                          updateSearchParams("status", value);
                        }}
                      >
                        <FormControl>
                          <SelectTrigger className="w-[140px]">
                            <SelectValue placeholder="Status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="all">All Status</SelectItem>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <Select
                        value={field.value}
                        onValueChange={(value) => {
                          field.onChange(value);
                          updateSearchParams("type", value);
                        }}
                      >
                        <FormControl>
                          <SelectTrigger className="w-[140px]">
                            <SelectValue placeholder="Type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="all">All Types</SelectItem>
                          <SelectItem value="single">Single</SelectItem>
                          <SelectItem value="combo">Combo</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
              </div>
            </form>
          </Form>
        </div>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">
                Products ({filteredProducts.length})
              </h3>
              <div className="flex items-center gap-2">
                <div className="flex border rounded-md">
                  <Button
                    variant={viewMode === "grid" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("grid")}
                    className="rounded-r-none border-r"
                  >
                    <Grid3X3 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === "list" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("list")}
                    className="rounded-l-none"
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
                <Filter className="h-4 w-4 text-muted-foreground" />
              </div>
            </div>

            {/* Products Display */}
            {viewMode === "grid" ? (
              /* Grid View */
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {filteredProducts.map((product) => (
                  <Card
                    key={product._id}
                    className="group gap-0 overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all duration-300 bg-background py-0"
                  >
                    {/* Image Container */}
                    <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                      <img
                        src={
                          getFullUrl(product.images[0]) || "/placeholder.svg"
                        }
                        alt={product.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />

                      {/* Status Badge Overlay */}
                      <div className="absolute top-3 right-3">
                        <Badge
                          variant={
                            product.status === "active"
                              ? "default"
                              : "secondary"
                          }
                          className="shadow-lg backdrop-blur-sm text-xs font-medium"
                        >
                          {product.status === "active" ? "Active" : "Inactive"}
                        </Badge>
                      </div>

                      {/* Type Badge Overlay */}
                      <div className="absolute top-3 left-3">
                        <Badge
                          variant="outline"
                          className="shadow-lg backdrop-blur-sm bg-white text-xs font-medium"
                        >
                          {product.type}
                        </Badge>
                      </div>

                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
                    </div>

                    {/* Content */}
                    <CardContent className="py-3 px-3 space-y-4 flex flex-col grow">
                      <div className="grow">
                        {/* Product Info */}
                        <div className="space-y-2">
                          <h4 className="font-semibold text-foreground line-clamp-2 leading-tight group-hover:text-primary transition-colors">
                            {product.title}
                          </h4>
                        </div>

                        {/* Pricing Section */}
                        <div className="space-y-2 flex items-center justify-between flex-wrap ">
                          {product.special_price &&
                          product.special_price < product.regular_price ? (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-lg font-semibold text-primary">
                                ৳ {product.special_price}
                              </span>
                              <span className="text-sm text-muted-foreground line-through">
                                ৳ {product.regular_price}
                              </span>
                              <Badge
                                variant="secondary"
                                className="text-xs font-medium"
                              >
                                {Math.round(
                                  ((product.regular_price -
                                    product.special_price) /
                                    product.regular_price) *
                                    100
                                )}
                                % OFF
                              </Badge>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="text-xl font-bold text-foreground">
                                ৳ {product.regular_price}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Product Details */}
                      <div className="flex items-center justify-between text-xs text-muted-foreground bg-muted px-3 py-2 rounded-lg">
                        {/* <span className="font-medium">SKU: {product.SKU}</span> */}
                        <span className="font-medium">
                          Category:{" "}
                          {typeof product.category_id === "object"
                            ? product.category_id.title
                            : product.category_id}
                        </span>

                        <span className="font-medium capitalize">
                          {product.type}
                        </span>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => setViewProduct(product)}
                          className="flex-1 font-medium"
                        >
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </Button>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-border hover:bg-muted hover:border-border"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <StrictUserPermissionsWrapper
                              permission={PERMISSIONS.PRODUCT.EDIT}
                            >
                              <DropdownMenuItem
                                asChild
                                className="cursor-pointer"
                              >
                                <Link
                                  href={`/admin/product-management/products/${product._id}/edit`}
                                >
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit Product
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleToggleStatus(product)}
                                className="cursor-pointer"
                              >
                                {product.status === "active" ? (
                                  <>
                                    <ToggleLeft className="mr-2 h-4 w-4" />
                                    Deactivate
                                  </>
                                ) : (
                                  <>
                                    <ToggleRight className="mr-2 h-4 w-4" />
                                    Activate
                                  </>
                                )}
                              </DropdownMenuItem>
                            </StrictUserPermissionsWrapper>
                            <StrictUserPermissionsWrapper
                              permission={PERMISSIONS.PRODUCT.PRINT_BARCODE}
                            >
                              <DropdownMenuItem
                                onClick={() => handleOpenBarcodeModal(product)}
                                className="cursor-pointer"
                              >
                                <Printer className="mr-2 h-4 w-4" />
                                Print Barcode
                              </DropdownMenuItem>
                            </StrictUserPermissionsWrapper>
                            <StrictUserPermissionsWrapper
                              permission={PERMISSIONS.PRODUCT.DELETE}
                            >
                              <DropdownMenuItem
                                onClick={() => setDeleteProductId(product._id)}
                                className="text-destructive focus:text-destructive cursor-pointer"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </StrictUserPermissionsWrapper>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              /* List View */
              <div className="space-y-4">
                {filteredProducts.map((product) => (
                  <Card
                    key={product._id}
                    className="group hover:shadow-lg transition-all duration-300"
                  >
                    <CardContent>
                      <div className="flex gap-6">
                        {/* Product Image */}
                        <div className="relative w-24 h-24 flex-shrink-0 overflow-hidden rounded-lg bg-muted">
                          <img
                            src={
                              getFullUrl(product.images[0]) ||
                              "/placeholder.svg"
                            }
                            alt={product.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          />
                        </div>

                        {/* Product Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-2">
                            <div className="min-w-0 flex-1">
                              <h4 className="text-lg font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                                {product.title}
                              </h4>
                              {product.subtitle && (
                                <p className="text-sm text-muted-foreground truncate mt-1">
                                  {product.subtitle}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 ml-4">
                              <Badge
                                variant={
                                  product.status === "active"
                                    ? "default"
                                    : "secondary"
                                }
                                className="text-xs font-medium"
                              >
                                {product.status === "active"
                                  ? "Active"
                                  : "Inactive"}
                              </Badge>
                              <Badge
                                variant="outline"
                                className="text-xs font-medium"
                              >
                                {product.type}
                              </Badge>
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4 justify-between">
                              {/* Price */}
                              <div className="flex items-center gap-2">
                                {product.special_price &&
                                product.special_price <
                                  product.regular_price ? (
                                  <>
                                    <span className="text-xl font-bold text-primary">
                                      ৳ {product.special_price}
                                    </span>
                                    <span className="text-sm text-muted-foreground line-through">
                                      ৳ {product.regular_price}
                                    </span>
                                    <Badge
                                      variant="secondary"
                                      className="text-xs font-medium"
                                    >
                                      {Math.round(
                                        ((product.regular_price -
                                          product.special_price) /
                                          product.regular_price) *
                                          100
                                      )}
                                      % OFF
                                    </Badge>
                                  </>
                                ) : (
                                  <span className="text-xl font-bold text-foreground">
                                    ৳ {product.regular_price}
                                  </span>
                                )}
                              </div>

                              {/* Category */}
                              <div className="text-sm text-muted-foreground">
                                <span className="font-medium">Category:</span>{" "}
                                {product.category_id &&
                                typeof product.category_id === "object"
                                  ? product.category_id.title
                                  : product.category_id}
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setViewProduct(product)}
                              >
                                <Eye className="mr-2 h-4 w-4" />
                                View
                              </Button>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button size="sm" variant="outline">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                  align="end"
                                  className="w-48"
                                >
                                  <StrictUserPermissionsWrapper
                                    permission={PERMISSIONS.PRODUCT.EDIT}
                                  >
                                    <DropdownMenuItem
                                      asChild
                                      className="cursor-pointer"
                                    >
                                      <Link
                                        href={`/admin/product-management/products/${product._id}/edit`}
                                      >
                                        <Edit className="mr-2 h-4 w-4" />
                                        Edit Product
                                      </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleToggleStatus(product)
                                      }
                                      className="cursor-pointer"
                                    >
                                      {product.status === "active" ? (
                                        <>
                                          <ToggleLeft className="mr-2 h-4 w-4" />
                                          Deactivate
                                        </>
                                      ) : (
                                        <>
                                          <ToggleRight className="mr-2 h-4 w-4" />
                                          Activate
                                        </>
                                      )}
                                    </DropdownMenuItem>
                                  </StrictUserPermissionsWrapper>
                                  <StrictUserPermissionsWrapper
                                    permission={PERMISSIONS.PRODUCT.PRINT_BARCODE}
                                  >
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleOpenBarcodeModal(product)
                                      }
                                      className="cursor-pointer"
                                    >
                                      <Printer className="mr-2 h-4 w-4" />
                                      Print Barcode
                                    </DropdownMenuItem>
                                  </StrictUserPermissionsWrapper>
                                  <StrictUserPermissionsWrapper
                                    permission={PERMISSIONS.PRODUCT.DELETE}
                                  >
                                    <DropdownMenuItem
                                      onClick={() =>
                                        setDeleteProductId(product._id)
                                      }
                                      className="text-destructive focus:text-destructive cursor-pointer"
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      Delete
                                    </DropdownMenuItem>
                                  </StrictUserPermissionsWrapper>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {filteredProducts.length === 0 && (
              <div className="text-center py-12">
                <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No products found</h3>
                <p className="text-muted-foreground mb-4">
                  Try adjusting your search or filter criteria.
                </p>
                <Button asChild>
                  <Link href="/admin/product-management/products/add">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Your First Product
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={!!deleteProductId}
        onOpenChange={() => setDeleteProductId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this product? This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                deleteProductId && handleDeleteProduct(deleteProductId)
              }
              className="text-destructive"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Barcode Generator Modal */}
      {barcodeProduct && (
        <BarcodeGeneratorModalEnhanced
          product={{
            _id: barcodeProduct._id,
            title: barcodeProduct.title,
            SKU: barcodeProduct.SKU,
            barcode: barcodeProduct.barcode || "",
          }}
          variants={barcodeVariants.map((v) => ({
            _id: v._id,
            SKU: v.SKU,
            barcode: v.barcode,
            variant_type: v.variant_type,
          }))}
          open={!!barcodeProduct}
          onOpenChange={(open) => {
            if (!open) {
              setBarcodeProduct(null);
              setBarcodeVariants([]);
            }
          }}
        />
      )}

      {/* Product Details Modal */}
      <ProductDetailsModalWrapper
        product={viewProduct}
        open={!!viewProduct}
        onOpenChange={(open) => !open && setViewProduct(null)}
        onToggleStatus={handleToggleStatus}
        onDelete={handleDeleteProduct}
        onPrintBarcode={handleOpenBarcodeModal}
        onEdit={(product) => {
          router.push(`/admin/product-management/products/${product._id}/edit`);
        }}
      />
    </>
  );
}
