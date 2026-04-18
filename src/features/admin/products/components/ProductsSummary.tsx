import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, TrendingUp, Tag, ShoppingCart } from "lucide-react";
import { getProductsSummary } from "../lib/api/productService";

export default async function ProductsSummary() {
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
    <div className="grid gap-4 md:grid-cols-4">
      {statsCards.map((card) => (
        <Card
          key={card.title}
          className="cursor-pointer hover:shadow-md transition-shadow"
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
            <card.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {card.value}
            </div>
            <p className="text-xs text-muted-foreground">{card.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
