import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Package } from "lucide-react";
import Image from "next/image";
import { PurchaseItem } from "../types/purchase.types";
import { getFullUrl } from "@/lib/uploadToCloud";

export default function ProductCardView({ items }: { items: PurchaseItem[] }) {
  return (
    <Card className="gradient-card shadow-card bg-purple-50 ">
      <CardHeader>
        <CardTitle className="flex items-center gap-3 text-xl">
          <div className="p-2 rounded-lg bg-primary/20">
            <Package className="h-6 w-6 text-primary" />
          </div>
          Products ({items.length} items)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1  gap-4">
          {items?.map((item, index) => (
            <Card
              key={index}
              className="border border-border/50 hover:bg-muted/30 transition-colors"
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <Image
                    src={
                      getFullUrl(
                        item?.product_variant_id?.product_id?.images[0]
                      ) || "/placeholder.svg?height=60&width=60"
                    }
                    alt={item.product_variant_id.SKU}
                    height={60}
                    width={60}
                    className="w-16 h-16 object-cover rounded-lg border"
                  />
                  <div className="flex-1 space-y-2">
                    <div>
                      <p className="font-medium text-lg">
                        {item.product_variant_id.product_id.title}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {item.product_variant_id.variant_type}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-sm font-semibold text-muted-foreground">
                          SKU
                        </p>
                        <code className="text-sm bg-muted px-2 py-1 rounded font-mono">
                          {item.product_variant_id.SKU}
                        </code>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-muted-foreground">
                          Unit Cost
                        </p>
                        <p className="font-medium">
                          ৳{item.unit_cost.toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-muted-foreground">
                          Quantity
                        </p>
                        <p className="font-medium">{item.purchase_unit}</p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-muted-foreground">
                          Subtotal
                        </p>
                        <p className="font-medium text-primary">
                          ৳{item.subtotal.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
