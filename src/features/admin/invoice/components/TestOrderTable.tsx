"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Printer, Download } from "lucide-react";
import { PDFDownloadLink } from "@react-pdf/renderer";

import type { IInvoiceSettings } from "../types/invoice.types";

import { toast } from "sonner";
import { IOrder, IOrderItem } from "../../orders/types/orderType";
import { invoiceTemplates, sampleInvoiceData } from "../lib/invoice-data";
import { mockOrders } from "../lib/order-data";
import InvoicePreview from "./InvoicePreview";
import PDFInvoice from "./PDFInvoice";

interface OrderTableProps {
  invoiceSettings: IInvoiceSettings;
}

export default function OrderTable({ invoiceSettings }: OrderTableProps) {
  const [selectedOrder, setSelectedOrder] = useState<
    (IOrder & { items: IOrderItem[] }) | null
  >(null);
  const [selectedTemplate, setSelectedTemplate] = useState<
    (typeof invoiceTemplates)[0] | null
  >(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const handlePrintDialog = (order: IOrder & { items: IOrderItem[] }) => {
    setSelectedOrder(order);
    setSelectedTemplate(
      invoiceTemplates.find((t) => t.isActive) || invoiceTemplates[0]
    );
    setDialogOpen(true);
  };

  const handlePrint = () => {
    if (!selectedTemplate || !selectedOrder) {
      toast.error("Please select a template and order");
      return;
    }
    window.print();
  };

  // Convert order data to match invoice data structure
  const getInvoiceData = (order: IOrder & { items: IOrderItem[] }) => {
    return {
      ...sampleInvoiceData,
      orderNumber: order.invoice_id || `ORD-${order._id}`,
      invoiceNumber: order.invoice_id || `INV-${order._id}`,
      orderDate: order.createdAt?.toISOString() || new Date().toISOString(),
      customer: {
        name: order.name || "N/A",
        email: order.email || "",
        phone: order.phone || "",
        address: order.address || "",
      },
      products: order.items.map((item, index) => ({
        id: item._id?.toString() || index.toString(),
        name: `Product ${item.product_variant_id}`, // In real app, you'd fetch product name
        sku: `SKU-${item.product_variant_id}`,
        quantity: item.quantity,
        price: item.unit_price,
        total: item.grand_total,
      })),
      subtotal: order.subtotal,
      tax: 0,
      shipping: order.shipping_charge || 0,
      discount: order.discount_amount || 0,
      total: order.grand_total,
      barcode: `BARCODE-${order.invoice_id || order._id}`,
      notes: {
        delivery: order.order_note || "Standard delivery",
        packing: order.packaging_note || "Pack securely",
        staff: order.staff_note || "",
      },
    };
  };

  const formatCurrency = (amount: number) => {
    return `৳${(amount / 100).toFixed(2)}`;
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: "bg-yellow-100 text-yellow-800",
      processing: "bg-blue-100 text-blue-800",
      in_courier: "bg-purple-100 text-purple-800",
      delivered: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800",
      returned: "bg-gray-100 text-gray-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  const getPaymentStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      paid: "bg-green-100 text-green-800",
      unpaid: "bg-red-100 text-red-800",
      partial: "bg-yellow-100 text-yellow-800",
      refunded: "bg-gray-100 text-gray-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-4">
      <div className="bg-white border rounded-lg shadow-sm">
        <div className="p-6">
          <h2 className="text-2xl font-bold mb-4">Orders</h2>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockOrders.map((order) => (
                  <TableRow key={`order-${order._id}`}>
                    <TableCell className="font-medium">
                      {order.invoice_id || `ORD-${order._id}`}
                    </TableCell>
                    <TableCell>{order.name || "N/A"}</TableCell>
                    <TableCell>{order.phone || "N/A"}</TableCell>
                    <TableCell>
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleDateString()
                        : "N/A"}
                    </TableCell>
                    <TableCell>{order.items.length} items</TableCell>
                    <TableCell className="font-medium">
                      {formatCurrency(order.grand_total)}
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(order.order_status)}>
                        {order.order_status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={getPaymentStatusColor(
                          order.payment_status || "unpaid"
                        )}
                      >
                        {order.payment_status || "unpaid"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePrintDialog(order)}
                        >
                          <Printer className="h-4 w-4 mr-1" />
                          Invoice
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* Print Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="no-print">
            <DialogTitle>Print Invoice</DialogTitle>
            <DialogDescription>
              Select a template to preview and print the invoice for{" "}
              {selectedOrder?.invoice_id ||
                (selectedOrder?._id ? selectedOrder._id.toString() : "")}
              .
            </DialogDescription>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="space-y-2 no-print">
                <label className="text-sm font-medium">Select Template</label>
                <Select
                  value={selectedTemplate?.id || ""}
                  onValueChange={(value) => {
                    const template = invoiceTemplates.find(
                      (t) => t.id === value
                    );
                    setSelectedTemplate(template || null);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a template" />
                  </SelectTrigger>
                  <SelectContent>
                    {invoiceTemplates.map((template) => (
                      <SelectItem key={template.id} value={template.id}>
                        {template.name} {template.isActive && "(Active)"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedTemplate && (
                <div className="border rounded-lg p-4">
                  <InvoicePreview
                    template={selectedTemplate}
                    settings={invoiceSettings}
                    orderData={getInvoiceData(selectedOrder)}
                  />
                </div>
              )}

              <div className="flex justify-end space-x-2 mt-4 no-print">
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handlePrint} disabled={!selectedTemplate}>
                  <Printer className="h-4 w-4 mr-2" />
                  Print
                </Button>
                {selectedTemplate && (
                  <PDFDownloadLink
                    document={
                      <PDFInvoice
                        template={selectedTemplate}
                        settings={invoiceSettings}
                        orderData={getInvoiceData(selectedOrder)}
                      />
                    }
                    fileName={`invoice-${
                      selectedOrder.invoice_id || selectedOrder._id
                    }-${selectedTemplate.name}.pdf`}
                  >
                    {({ loading }) => (
                      <Button disabled={loading}>
                        <Download className="h-4 w-4 mr-2" />
                        {loading ? "Generating PDF..." : "Download PDF"}
                      </Button>
                    )}
                  </PDFDownloadLink>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
