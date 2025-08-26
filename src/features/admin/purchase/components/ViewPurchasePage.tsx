"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Edit,
  Package,
  Calendar,
  FileText,
  DollarSign,
  User,
  Phone,
  Mail,
  MapPin,
  Printer,
  Download,
} from "lucide-react";
import Image from "next/image";
import { mockPurchases, Purchase } from "../mockdata/mockPurchases";

export default function ViewPurchasePage() {
  const params = useParams();
  const router = useRouter();
  const [purchase, setPurchase] = useState<Purchase | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPurchase = () => {
      const foundPurchase = mockPurchases.find((p) => p._id === params.id);
      setPurchase(foundPurchase || null);
      setLoading(false);
    };

    loadPurchase();
  }, [params.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-primary/5 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-32 bg-muted rounded-lg"></div>
            <div className="h-96 bg-muted rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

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
        <div className="relative rounded-lg p-8 bg-gradient-to-br from-green-500 to-teal-600 transform hover:scale-[1.02] transition-all duration-300 overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <Button
                onClick={() => router.back()}
                variant="secondary"
                className="bg-white/20 hover:bg-white/30 text-white border-white/30"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div className="flex gap-3">
                <Button
                  onClick={() => router.push(`/purchases/${purchase._id}/edit`)}
                  variant="secondary"
                  className="bg-white/20 hover:bg-white/30 text-white border-white/30"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
                <Button
                  variant="secondary"
                  className="bg-white/20 hover:bg-white/30 text-white border-white/30"
                >
                  <Printer className="h-4 w-4 mr-2" />
                  Print
                </Button>
                <Button
                  variant="secondary"
                  className="bg-white/20 hover:bg-white/30 text-white border-white/30"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </div>
            </div>
            <div className="text-center">
              <h1 className="text-4xl font-extrabold text-white mb-2 tracking-tight drop-shadow-md">
                Purchase Order Details
              </h1>
              <p className="text-white/80 text-lg">
                Invoice: {purchase.invoice_number}
              </p>
              <div className="mt-4 h-1 w-24 bg-white/30 mx-auto rounded-full"></div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Purchase Information */}
            <Card className="gradient-card shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-2xl">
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
                        <p className="font-semibold">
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
                        <p className="font-semibold">
                          {purchase.invoice_number}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">
                        Payment Status
                      </p>
                      <Badge
                        variant={
                          purchase.payment_status === "paid"
                            ? "default"
                            : purchase.payment_status === "partial"
                            ? "secondary"
                            : "destructive"
                        }
                        className="capitalize text-sm px-3 py-1"
                      >
                        {purchase.payment_status}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">
                        Order Status
                      </p>
                      <Badge
                        variant={
                          purchase.status === "completed"
                            ? "default"
                            : purchase.status === "pending"
                            ? "secondary"
                            : "destructive"
                        }
                        className="capitalize text-sm px-3 py-1"
                      >
                        {purchase.status}
                      </Badge>
                    </div>
                  </div>
                </div>

                {purchase.note && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">
                        Notes
                      </p>
                      <p className="text-foreground bg-muted/30 p-3 rounded-lg border">
                        {purchase.note}
                      </p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Products List */}
            <Card className="gradient-card shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-2xl">
                  <div className="p-2 rounded-lg bg-primary/20">
                    <Package className="h-6 w-6 text-primary" />
                  </div>
                  Products ({purchase.products.length} items)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border/50">
                        <th className="text-left p-4 font-semibold">Product</th>
                        <th className="text-left p-4 font-semibold">SKU</th>
                        <th className="text-left p-4 font-semibold">
                          Unit Cost
                        </th>
                        <th className="text-left p-4 font-semibold">
                          Quantity
                        </th>
                        <th className="text-left p-4 font-semibold">
                          Subtotal
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {purchase.products.map((product, index) => (
                        <tr
                          key={index}
                          className="border-b border-border/50 hover:bg-muted/30 transition-colors"
                        >
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <Image
                                src={
                                  product.image ||
                                  "/placeholder.svg?height=40&width=40"
                                }
                                alt={product.name}
                                height={40}
                                width={40}
                                className="w-10 h-10 object-cover rounded-lg border"
                              />
                              <div>
                                <p className="font-medium">{product.name}</p>
                                {product.variation && (
                                  <p className="text-sm text-muted-foreground">
                                    {product.variation}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <code className="text-sm bg-muted px-2 py-1 rounded font-mono">
                              {product.sku}
                            </code>
                          </td>
                          <td className="p-4 font-medium">
                            ${product.unit_cost.toFixed(2)}
                          </td>
                          <td className="p-4 font-medium">
                            {product.purchase_unit}
                          </td>
                          <td className="p-4 font-bold text-primary">
                            ${product.subtotal.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Supplier Information */}
            <Card className="gradient-card shadow-card">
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
                    {purchase.supplier.name}
                  </p>
                  <p className="text-sm text-muted-foreground">Supplier</p>
                </div>
                <Separator />
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-primary" />
                    <span className="text-sm">{purchase.supplier.email}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-primary" />
                    <span className="text-sm">{purchase.supplier.phone}</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="h-4 w-4 text-primary mt-0.5" />
                    <span className="text-sm">{purchase.supplier.email}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Financial Summary */}
            <Card className="gradient-card shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-xl">
                  <div className="p-2 rounded-lg bg-primary/20">
                    <DollarSign className="h-5 w-5 text-primary" />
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
                      ${purchase.product_total.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Discount:</span>
                    <span className="font-medium text-red-600">
                      -${purchase.discount.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Other Cost:</span>
                    <span className="font-medium">
                      ${purchase.other_cost.toFixed(2)}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-lg font-bold">
                    <span>Grand Total:</span>
                    <span className="text-primary">
                      ${purchase.grand_total.toFixed(2)}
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
                      ${purchase.supplier_payable_amount.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Paid Amount:</span>
                    <span className="font-medium text-green-600">
                      ${purchase.supplier_paid_amount.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Due Now:</span>
                    <span className="font-medium text-orange-600">
                      ${purchase.supplier_due_now.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Due:</span>
                    <span className="font-bold text-red-600">
                      ${purchase.supplier_total_due.toFixed(2)}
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
