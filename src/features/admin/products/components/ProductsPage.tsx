"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  TrendingUp,
  Tag,
  ShoppingCart,
} from "lucide-react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";
import { useDebounce } from "@/hook/useDebounce";
import { PageHeaderSkeleton } from "../../expenses/expense/components/skeletons/PageHeaderSkeleton";
import { StatsCardsSkeleton } from "../../expenses/expense/components/skeletons/StatsCardsSkeleton";
import { DataTableSkeleton } from "../../expenses/expense/components/skeletons/DataTableSkeleton";
import { BarcodeGeneratorModal } from "./BarcodeGeneratorModal";
import { ProductDetailsModal } from "./ProductDetailsModal";
import {
  deleteProduct,
  getProducts,
  getProductsSummary,
  toggleProductStatus,
} from "../lib/api/productService";
import { Product } from "../types/products.types";
import {
  Attribute,
  AttributeItem,
} from "../../attributes/types/attribute.types";

const filterSchema = z.object({
  search: z.string(),
  status: z.enum(["all", "active", "inactive"]),
  category_id: z.enum(["all", "cat_1", "cat_2", "cat_3", "cat_4"]),
  brand: z.enum(["all", "brand_1", "brand_2", "brand_3", "brand_4"]),
  type: z.enum(["all", "single", "combo"]),
});

type FilterFormValues = z.infer<typeof filterSchema>;

interface ProductsPageProps {
  attributes: Attribute[];
  attributeItems: AttributeItem[];
}

export default function ProductsPage({
  attributes,
  attributeItems,
}: ProductsPageProps) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterLoading, setFilterLoading] = useState(false);
  const [summaryData, setSummaryData] = useState({
    total_products: 0,
    active_products: 0,
    inactive_products: 0,
    landing_products: 0,
    combo_products: 0,
    recent_products: 0,
    products_on_sale: 0,
  });

  // Dialog states
  const [deleteProductId, setDeleteProductId] = useState<string | null>(null);
  const [barcodeProduct, setBarcodeProduct] = useState<Product | null>(null);
  const [viewProduct, setViewProduct] = useState<Product | null>(null);

  const form = useForm<FilterFormValues>({
    resolver: zodResolver(filterSchema),
    defaultValues: {
      search: "",
      status: "all",
      category_id: "all",
      brand: "all",
      type: "all",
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
      const matchesSearch =
        !debouncedSearchTerm ||
        product.title
          .toLowerCase()
          .includes(debouncedSearchTerm.toLowerCase()) ||
        product.SKU.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
        (product.short_description &&
          product.short_description
            .toLowerCase()
            .includes(debouncedSearchTerm.toLowerCase()));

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

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      await Promise.all([fetchProductsFromAPI(), fetchSummary()]);
    } catch (error) {
      console.error("Error fetching initial data:", error);
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const fetchProductsFromAPI = useCallback(
    async (opts?: {
      search?: string;
      status?: "active" | "inactive";
      category_id?: string;
      brand?: string;
      type?: string;
    }) => {
      try {
        setFilterLoading(true);
        const params: Parameters<typeof getProducts>[0] = {
          page: 1,
          limit: 100,
          sort: "created_at",
          order: "desc",
        };
        if (opts?.search) params.search = opts.search;
        if (opts?.status) params.status = opts.status;
        if (opts?.category_id) params.category_id = opts.category_id;
        if (opts?.brand) params.brand = opts.brand;
        if (opts?.type) params.type = opts.type;

        const response = await getProducts(params);
        setProducts(response.data.products);
      } catch (error) {
        console.error("Error fetching products:", error);
        toast.error("Failed to fetch products");
      } finally {
        setFilterLoading(false);
      }
    },
    []
  );

  const fetchSummary = useCallback(async () => {
    try {
      const response = await getProductsSummary();
      setSummaryData(response.data);
    } catch (error) {
      console.error("Error fetching summary:", error);
      toast.error("Failed to fetch summary data");
    }
  }, []);

  const refreshData = useCallback(async () => {
    const { search, status, category_id, brand, type } = form.getValues();
    await Promise.all([
      fetchProductsFromAPI({
        search: search || undefined,
        status:
          status !== "all" ? (status as "active" | "inactive") : undefined,
        category_id: category_id !== "all" ? category_id : undefined,
        brand: brand !== "all" ? brand : undefined,
        type: type !== "all" ? type : undefined,
      }),
      fetchSummary(),
    ]);
  }, [fetchProductsFromAPI, fetchSummary, form]);

  const handleDeleteProduct = useCallback(
    async (productId: string) => {
      try {
        await deleteProduct(productId);
        await refreshData();
        setDeleteProductId(null);
        toast.success("Product deleted successfully");
      } catch (error) {
        console.error("Error deleting product:", error);
        toast.error("Failed to delete product");
      }
    },
    [refreshData]
  );

  const handleToggleStatus = useCallback(
    async (product: Product) => {
      const originalProducts = [...products];
      const newStatus = product.status === "active" ? "inactive" : "active";

      // Optimistic update
      setProducts((prev) =>
        prev.map((p) =>
          p._id === product._id ? { ...p, status: newStatus } : p
        )
      );

      try {
        await toggleProductStatus(product._id, newStatus);
        await fetchSummary();
        toast.success(
          `Product ${
            newStatus === "active" ? "activated" : "deactivated"
          } successfully`
        );
      } catch (error) {
        console.error("Error toggling product status:", error);
        setProducts(originalProducts);
        toast.error("Failed to update product status");
      }
    },
    [products, fetchSummary]
  );

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(price / 100);
  };

  if (loading) {
    return (
      <div className="container mx-auto">
        <div className="space-y-6">
          <PageHeaderSkeleton />
          <StatsCardsSkeleton />
          <DataTableSkeleton />
        </div>
      </div>
    );
  }

  const statsCards = [
    {
      title: "Total Products",
      value: summaryData.total_products,
      description: "All products",
      icon: Package,
    },
    {
      title: "Active Products",
      value: summaryData.active_products,
      description: "Currently active",
      icon: TrendingUp,
    },
    {
      title: "Products on Sale",
      value: summaryData.products_on_sale,
      description: "Special pricing",
      icon: Tag,
    },
    {
      title: "Combo Products",
      value: summaryData.combo_products,
      description: "Bundle products",
      icon: ShoppingCart,
    },
  ];

  return (
    <div className=" mx-auto">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Product Management
            </h1>
            <p className="text-muted-foreground">
              Manage your product inventory and catalog effectively.
            </p>
          </div>
          <Button asChild>
            <Link href="/admin/product-management/products/add">
              <Plus className="mr-2 h-4 w-4" />
              Add Product
            </Link>
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          {statsCards.map((card) => (
            <Card
              key={card.title}
              className="cursor-pointer hover:shadow-md transition-shadow"
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {card.title}
                </CardTitle>
                <card.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">
                  {card.value}
                </div>
                <p className="text-xs text-muted-foreground">
                  {card.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Search and Filter */}
        <Card>
          <CardHeader>
            <Form {...form}>
              <form
                className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
                noValidate
              >
                <div className="flex items-center space-x-2">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <FormField
                    control={form.control}
                    name="search"
                    render={({ field }) => (
                      <FormItem className="w-full max-w-sm">
                        <FormControl>
                          <Input
                            placeholder="Search products by name, SKU, or description..."
                            {...field}
                            className="max-w-sm"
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
                          onValueChange={field.onChange}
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
                          onValueChange={field.onChange}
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
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">
                  Products ({filteredProducts.length})
                </h3>
                <Filter className="h-4 w-4 text-muted-foreground" />
              </div>

              {/* Products Grid */}
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {filteredProducts.map((product) => (
                  <Card
                    key={product._id}
                    className="group overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all duration-300 bg-background py-0"
                  >
                    {/* Image Container */}
                    <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                      <img
                        src={product.images[0] || "/placeholder.svg"}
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
                          className="shadow-lg backdrop-blur-sm text-xs font-medium"
                        >
                          {product.type}
                        </Badge>
                      </div>

                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
                    </div>

                    {/* Content */}
                    <CardContent className="p-5 space-y-4 flex flex-col grow">
                      <div className="grow">
                        {/* Product Info */}
                        <div className="space-y-2">
                          <h4 className="font-semibold text-foreground line-clamp-2 leading-tight group-hover:text-primary transition-colors">
                            {product.title}
                          </h4>
                          {product.subtitle && (
                            <p className="text-sm text-muted-foreground line-clamp-1 leading-relaxed">
                              {product.subtitle}
                            </p>
                          )}
                        </div>

                        {/* Pricing Section */}
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl font-bold text-foreground">
                              {formatPrice(product.regular_price)}
                            </span>
                            {product.special_price &&
                              product.special_price < product.regular_price && (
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
                              )}
                          </div>
                          {product.special_price &&
                            product.special_price < product.regular_price && (
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground line-through">
                                  {formatPrice(product.regular_price)}
                                </span>
                                <span className="text-lg font-semibold text-primary">
                                  {formatPrice(product.special_price)}
                                </span>
                              </div>
                            )}
                        </div>
                      </div>

                      {/* Product Details */}
                      <div className="flex items-center justify-between text-xs text-muted-foreground bg-muted px-3 py-2 rounded-lg">
                        <span className="font-medium">SKU: {product.SKU}</span>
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
                            <DropdownMenuItem
                              onClick={() => setBarcodeProduct(product)}
                              className="cursor-pointer"
                            >
                              <Printer className="mr-2 h-4 w-4" />
                              Print Barcode
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeleteProductId(product._id)}
                              className="text-destructive focus:text-destructive cursor-pointer"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {filteredProducts.length === 0 && (
                <div className="text-center py-12">
                  <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">
                    No products found
                  </h3>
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
      </div>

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
        <BarcodeGeneratorModal
          product={{
            _id: barcodeProduct._id,
            title: barcodeProduct.title,
            SKU: barcodeProduct.SKU,
            barcode: barcodeProduct.barcode || 0,
          }}
          open={!!barcodeProduct}
          onOpenChange={() => setBarcodeProduct(null)}
        />
      )}

      {/* Product Details Modal */}
      <ProductDetailsModal
        product={viewProduct}
        open={!!viewProduct}
        onOpenChange={(open) => !open && setViewProduct(null)}
        onToggleStatus={handleToggleStatus}
        onDelete={handleDeleteProduct}
        onPrintBarcode={setBarcodeProduct}
        onEdit={(product) => {
          router.push(`/admin/product-management/products/${product._id}/edit`);
        }}
      />
    </div>
  );
}
