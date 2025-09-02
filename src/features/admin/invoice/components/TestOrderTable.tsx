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
import { Printer, Download } from "lucide-react";
import { PDFDownloadLink } from "@react-pdf/renderer";
import InvoicePreview from "./InvoicePreview";
import PDFInvoice from "./PDFInvoice";
import { IInvoiceSettings } from "../types/invoice.types";
import { invoiceTemplates, sampleInvoiceData } from "../lib/invoice-data";
import { toast } from "sonner";
import { orders } from "../lib/order-data";

interface OrderTableProps {
  invoiceSettings: IInvoiceSettings;
}

export default function TestOrderTable({ invoiceSettings }: OrderTableProps) {
  const [selectedOrder, setSelectedOrder] = useState<(typeof orders)[0] | null>(
    null
  );
  const [selectedTemplate, setSelectedTemplate] = useState<
    (typeof invoiceTemplates)[0] | null
  >(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const handlePrintDialog = (order: (typeof orders)[0]) => {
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

  // Convert order data to match sampleInvoiceData structure for InvoicePreview and PDFInvoice
  const getInvoiceData = (order: (typeof orders)[0]) => {
    return {
      ...sampleInvoiceData,
      orderNumber: order.orderNumber,
      invoiceNumber: order.orderNumber.replace("kf-ORD-", "INV-"),
      orderDate: order.orderDate,
      customer: {
        name: order.customerName,
        email: order.email,
        phone: order.phone,
        address: order.address,
      },
      products: order.products.map((product) => ({
        ...product,
        sku: `SKU-${product.id}`,
        total: product.quantity * product.price,
      })),
      subtotal: order.products.reduce(
        (sum, p) => sum + p.quantity * p.price,
        0
      ),
      tax:
        order.total -
        order.products.reduce((sum, p) => sum + p.quantity * p.price, 0),
      shipping: order.shippingCharge,
      discount: order.discountAmount,
      total: order.total,
      barcode: `BARCODE-${order.orderNumber}`,
      notes: {
        delivery:
          order.orderTag === "express"
            ? "Express delivery requested"
            : "Standard delivery",
        packing: "Pack securely",
        staff: "Customer requested express shipping",
      },
    };
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-4">
      <div className="bg-white border rounded-lg shadow-sm">
        <div className="p-6">
          <h2 className="text-2xl font-bold mb-4">Orders</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>{order.orderNumber}</TableCell>
                  <TableCell>{order.customerName}</TableCell>
                  <TableCell>
                    {new Date(order.orderDate).toLocaleDateString()}
                  </TableCell>
                  <TableCell>${order.total.toFixed(2)}</TableCell>
                  <TableCell>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        order.status === "processing"
                          ? "bg-blue-100 text-blue-800"
                          : order.status === "pending"
                          ? "bg-yellow-100 text-yellow-800"
                          : order.status === "shipped"
                          ? "bg-green-100 text-green-800"
                          : order.status === "delivered"
                          ? "bg-purple-100 text-purple-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {order.status}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePrintDialog(order)}
                    >
                      <Printer className="h-4 w-4 mr-2" />
                      Print Invoice
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Print Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader className="no-print">
            <DialogTitle>Print Invoice</DialogTitle>
            <DialogDescription>
              Select a template to preview and print the invoice for order{" "}
              {selectedOrder?.orderNumber || ""}.
            </DialogDescription>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="space-y-2">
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
                <InvoicePreview
                  template={selectedTemplate}
                  settings={invoiceSettings}
                  orderData={getInvoiceData(selectedOrder)}
                />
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
                    fileName={`invoice-${selectedOrder.orderNumber}-${selectedTemplate.name}.pdf`}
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
