"use client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Calendar,
  FileText,
  User,
  Phone,
  Mail,
  MapPin,
  Wallet,
} from "lucide-react";
import { PurchaseForView } from "../types/purchase.types";
import ProductCardView from "./ProductCardView";
import HeaderPurchase from "./HeaderPurchase";
import { formatCurrency } from "@/utils/formatCurrency";

export default function ViewPurchasePage({
  purchase,
}: {
  purchase: PurchaseForView;
}) {
  const router = useRouter();

  if (!purchase) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-primary/5 p-6">
        <div className="max-w-7xl mx-auto">
          <Card className="text-center py-16">
            <CardContent>
              <h2 className="text-2xl font-bold text-muted-foreground mb-4">
                Purchase Not Found
              </h2>
              <p className="text-muted-foreground mb-6">
                The purchase order you're looking for doesn't exist.
              </p>
              <Button onClick={() => router.push("/purchases")}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Purchases
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-primary/5 ">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <HeaderPurchase
          title="Purchase Order Details"
          subtitle={`Invoice: ${purchase.invoice_no}`}
        />

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Purchase Information */}
            <Card className="gradient-card shadow-card bg-purple-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-xl">
                  <div className="p-2 rounded-lg bg-primary/20">
                    <FileText className="h-6 w-6 text-primary" />
                  </div>
                  Purchase Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <Calendar className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Purchase Date
                        </p>
                        <p className="font-medium">
                          {new Date(purchase.purchase_date).toLocaleDateString(
                            "en-US",
                            {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            }
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Invoice Number
                        </p>
                        <p className="font-medium">{purchase.invoice_no}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {purchase.purchase_note && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">
                        Notes
                      </p>
                      <p className="text-foreground bg-white p-3 rounded-lg border ">
                        {purchase.purchase_note}
                      </p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Products List */}
            <ProductCardView items={purchase.items} />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Supplier Information */}
            <Card className="gradient-card shadow-card bg-yellow-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-xl">
                  <div className="p-2 rounded-lg bg-primary/20">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  Supplier Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="font-semibold text-lg">
                    {purchase.supplier_id.name}
                  </p>
                  <p className="text-sm text-muted-foreground">Supplier</p>
                </div>
                <Separator />
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-primary" />
                    <span className="text-sm">
                      {purchase.supplier_id.email}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-primary" />
                    <span className="text-sm">
                      {purchase.supplier_id.phone}
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="h-4 w-4 text-primary mt-0.5" />
                    <span className="text-sm">
                      {purchase.supplier_id.address}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Financial Summary */}
            <Card className="gradient-card shadow-card bg-yellow-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-xl">
                  <div className="p-2 rounded-lg bg-primary/20">
                    <Wallet className="h-5 w-5 text-primary" />
                  </div>
                  Financial Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Product Total:
                    </span>
                    <span className="font-medium">
                      {formatCurrency(purchase.product_total)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Discount:</span>
                    <span className="font-medium text-red-600">
                      -{formatCurrency(purchase.discount_amount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Other Cost:</span>
                    <span className="font-medium">
                      {purchase.other_cost.toFixed(2)}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-lg font-bold">
                    <span>Grand Total:</span>
                    <span className="text-primary">
                      {formatCurrency(purchase.grand_total)}
                    </span>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Supplier Payable:
                    </span>
                    <span className="font-medium">
                      {formatCurrency(purchase.supplier_payable_amount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Paid Amount:</span>
                    <span className="font-medium text-green-600">
                      {formatCurrency(purchase.supplier_paid_amount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Due Now:</span>
                    <span className="font-medium text-orange-600">
                      {formatCurrency(purchase.supplier_due_now)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Due:</span>
                    <span className="font-bold text-red-600">
                      {formatCurrency(purchase.supplier_total_due)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
