import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Package, TrendingUp, Tag, ShoppingCart } from "lucide-react";
import { getProducts, getProductsSummary } from "../lib/api/productService";
import {
  Attribute,
  AttributeItem,
} from "../../attributes/types/attribute.types";
import { AllProducts } from "./AllProducts";
import { PERMISSIONS } from "../../permission/lib/constants";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";

interface ProductsPageProps {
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

// Server component for stats
async function ProductsSummary() {
  const summaryResponse = await getProductsSummary();
  const summary = summaryResponse.data;

  const statsCards = [
    {
      title: "Total Products",
      value: summary.total_products,
      description: "All products",
      icon: Package,
    },
    {
      title: "Active Products",
      value: summary.active_products,
      description: "Currently active",
      icon: TrendingUp,
    },
    {
      title: "Products on Sale",
      value: summary.products_on_sale,
      description: "Special pricing",
      icon: Tag,
    },
    {
      title: "Combo Products",
      value: summary.combo_products,
      description: "Bundle products",
      icon: ShoppingCart,
    },
  ];

  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
      {statsCards.map((card) => (
        <Card
          key={card.title}
          className="group relative overflow-hidden border-0 bg-gradient-to-br from-background to-muted/20 shadow-sm hover:shadow-xl transition-all duration-500 cursor-pointer"
        >
          {/* Background gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-primary/5 group-hover:to-primary/10 transition-all duration-500" />

          {/* Animated background pattern */}
          <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-primary/10 to-primary/5 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />

          <CardContent className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className="flex gap-2 items-center">
                <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 group-hover:from-primary/30 group-hover:to-primary/20 transition-all duration-300">
                  <card.icon className="w-6 h-6 text-primary group-hover:scale-110 transition-transform duration-300" />
                </div>

                <div className="text-3xl font-bold text-foreground group-hover:text-primary transition-colors duration-300 tabular-nums">
                  {card.value.toLocaleString()}
                </div>
              </div>
              <div className="flex items-center text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded-full">
                <div className="w-2 h-2 rounded-full bg-primary mr-2 animate-pulse" />
                Live
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-sm font-medium text-muted-foreground/80 uppercase tracking-wider">
                {card.title}
              </div>
              <div className="text-xs text-muted-foreground">
                {card.description}
              </div>
            </div>
          </CardContent>

          {/* Shine effect on hover */}
          <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12 transform translate-x-full group-hover:-translate-x-full transition-transform duration-1000" />
          </div>
        </Card>
      ))}
    </div>
  );
}

// Server component for products list
async function ProductsList({
  searchParams,
  attributes,
  attributeItems,
}: {
  searchParams?: ProductsPageProps["searchParams"];
  attributes: Attribute[];
  attributeItems: AttributeItem[];
}) {
  const params = {
    page: Number(searchParams?.page) || 1,
    limit: 100,
    sort: "created_at" as const,
    order: "desc" as const,
    ...(searchParams?.search && { search: searchParams.search }),
    ...(searchParams?.status &&
      searchParams.status !== "all" && {
        status: searchParams.status as "active" | "inactive",
      }),
    ...(searchParams?.category_id &&
      searchParams.category_id !== "all" && {
        category_id: searchParams.category_id,
      }),
    ...(searchParams?.brand &&
      searchParams.brand !== "all" && {
        brand: searchParams.brand,
      }),
    ...(searchParams?.type &&
      searchParams.type !== "all" && {
        type: searchParams.type,
      }),
  };

  const productsResponse = await getProducts(params);
  const products = productsResponse.data.products;

  return (
    <AllProducts
      initialProducts={products}
      attributes={attributes}
      attributeItems={attributeItems}
      searchParams={searchParams}
    />
  );
}

export default function ProductsPage({
  attributes,
  attributeItems,
  searchParams,
}: ProductsPageProps) {
  return (
    <div className="container mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
          <p className="text-muted-foreground">
            Manage your product catalog and inventory
          </p>
        </div>
        <StrictUserPermissionsWrapper permission={PERMISSIONS.PRODUCT.VIEW}>
          <Button asChild className="gap-2">
            <Link href="/admin/product-management/products/add">
              <Plus className="h-4 w-4" />
              Add Product
            </Link>
          </Button>
        </StrictUserPermissionsWrapper>
      </div>

      {/* Stats Cards with Suspense for streaming */}
      <Suspense
        fallback={
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4 animate-pulse">
            {[...Array(4)].map((_, i) => (
              <Card
                key={i}
                className="border-0 bg-gradient-to-br from-background to-muted/20"
              >
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 bg-muted rounded-xl" />
                    <div className="h-6 bg-muted rounded-full w-12" />
                  </div>
                  <div className="space-y-2">
                    <div className="h-8 bg-muted rounded w-16" />
                    <div className="h-4 bg-muted rounded w-24" />
                    <div className="h-3 bg-muted rounded w-20" />
                  </div>
                  <div className="pt-4 border-t border-muted/20">
                    <div className="flex justify-between">
                      <div className="h-3 bg-muted rounded w-16" />
                      <div className="h-3 bg-muted rounded w-12" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        }
      >
        <ProductsSummary />
      </Suspense>

      {/* Products List with Suspense for streaming */}
      <Suspense
        fallback={
          <div className="space-y-4 animate-pulse">
            <div className="h-10 bg-muted rounded" />
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <div className="aspect-[4/3] bg-muted" />
                  <CardContent className="p-4 space-y-2">
                    <div className="h-5 bg-muted rounded w-3/4" />
                    <div className="h-4 bg-muted rounded w-1/2" />
                    <div className="h-6 bg-muted rounded w-20" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        }
      >
        <ProductsList
          searchParams={searchParams}
          attributes={attributes}
          attributeItems={attributeItems}
        />
      </Suspense>
    </div>
  );
}
