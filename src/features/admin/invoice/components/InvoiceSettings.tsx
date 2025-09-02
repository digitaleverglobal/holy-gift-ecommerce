"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Eye, Settings, Download, FileText, Printer } from "lucide-react";
import { invoiceSettings, invoiceTemplates } from "../lib/invoice-data";
import InvoicePreview from "./InvoicePreview";
import { ISettings } from "../types/invoice.types";
import { PDFDownloadLink } from "@react-pdf/renderer";
import PDFInvoice from "./PDFInvoice";

export default function InvoiceSettings() {
  const [settings, setSettings] = useState(invoiceSettings);
  const [templates, setTemplates] = useState(invoiceTemplates);
  const [selectedTemplate, setSelectedTemplate] = useState<
    (typeof invoiceTemplates)[0] | null
  >(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const updateSetting = (key: string, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const toggleTemplate = (templateId: string) => {
    setTemplates((prev) =>
      prev.map((template) =>
        template.id === templateId
          ? { ...template, isActive: !template.isActive }
          : template
      )
    );
  };

  const openPreview = (template: any) => {
    setSelectedTemplate(template);
    setPreviewOpen(true);
  };

  return (
    <div className="min-h-screen ">
      {/* Header */}
      <header className="bg-white/70 border border-gray-200">
        <div className="max-w-7xl mx-auto px-4 ">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-1">
                <FileText /> Invoice Settings
              </h1>
            </div>
            <Button>
              <Settings className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Settings Panel */}
          <div className="lg:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>General Settings</CardTitle>
                <CardDescription>
                  Configure basic invoice options
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <Label htmlFor="double-print">Print Double Invoice</Label>
                  <Switch
                    id="double-print"
                    checked={settings.printDouble}
                    onCheckedChange={(checked) =>
                      updateSetting("printDouble", checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="second-print-alert">
                    Alert on Second Time Print
                  </Label>
                  <Switch
                    id="second-print-alert"
                    checked={settings.alertSecondPrint}
                    onCheckedChange={(checked) =>
                      updateSetting("alertSecondPrint", checked)
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="invoice-color">Invoice Color</Label>
                  <Input
                    id="invoice-color"
                    type="color"
                    value={settings.invoiceColor}
                    onChange={(e) =>
                      updateSetting("invoiceColor", e.target.value)
                    }
                    className="h-10"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="order-prefix">Order ID Prefix</Label>
                  <Input
                    id="order-prefix"
                    value={settings.orderPrefix}
                    onChange={(e) =>
                      updateSetting("orderPrefix", e.target.value)
                    }
                    placeholder="kf-"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Display Options</CardTitle>
                <CardDescription>
                  Control what appears on invoices
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { key: "enableLogo", label: "Enable Logo" },
                  { key: "enableCourierName", label: "Enable Courier Name" },
                  { key: "enableBarcode", label: "Enable Barcode" },
                  {
                    key: "enableBarcodeNumber",
                    label: "Enable Barcode Number",
                  },
                  {
                    key: "hideCustomerAddress",
                    label: "Hide Customer Address",
                  },
                  { key: "showInvoiceSerial", label: "Show Invoice Serial" },
                  { key: "showDeliveryNote", label: "Show Delivery Note" },
                  { key: "showPackingNote", label: "Show Packing Note" },
                  { key: "showProductInfo", label: "Show Product Info" },
                  { key: "showProductSKU", label: "Show Product SKU" },
                ].map((option) => (
                  <div
                    key={option.key}
                    className="flex items-center justify-between"
                  >
                    <Label>{option.label}</Label>
                    <Switch
                      checked={Boolean(settings[option.key as keyof ISettings])}
                      onCheckedChange={(checked) =>
                        updateSetting(option.key, checked)
                      }
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Custom Text</CardTitle>
                <CardDescription>
                  Add custom header and footer text
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="header-text">Invoice Header Text</Label>
                  <Textarea
                    id="header-text"
                    value={settings.headerText}
                    onChange={(e) =>
                      updateSetting("headerText", e.target.value)
                    }
                    placeholder="Enter header text..."
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="footer-text">Invoice Footer Text</Label>
                  <Textarea
                    id="footer-text"
                    value={settings.footerText}
                    onChange={(e) =>
                      updateSetting("footerText", e.target.value)
                    }
                    placeholder="Enter footer text..."
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="order-by">Multiple Invoice Order by</Label>
                  <Select
                    value={settings.orderBy}
                    onValueChange={(value) => updateSetting("orderBy", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="invoice_id">Invoice ID</SelectItem>
                      <SelectItem value="product_title">
                        Product Title
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Templates Grid */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Invoice Templates</CardTitle>
                <CardDescription>
                  Choose and configure your invoice templates
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-4">
                  {templates.map((template) => (
                    <Card
                      key={template.id}
                      className={`relative transition-all duration-200 hover:shadow-md ${
                        template.isActive ? "ring-2 ring-blue-500" : ""
                      }`}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-sm font-medium">
                            {template.name}
                          </CardTitle>
                          <Badge
                            variant={
                              template.isActive ? "default" : "secondary"
                            }
                          >
                            {template.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                        <CardDescription className="text-xs">
                          {template.description}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div
                          className={`h-32 rounded border-2 border-dashed border-gray-200 flex items-center justify-center mb-4 ${template.preview.bgColor}`}
                        >
                          <div className="text-center">
                            <div
                              className={`text-xs font-bold mb-1 ${template.preview.textColor}`}
                            >
                              {template.preview.title}
                            </div>
                            <div
                              className={`w-16 h-px mx-auto mb-1 ${template.preview.lineColor}`}
                            />
                            <div
                              className={`text-xs ${template.preview.textColor}`}
                            >
                              {template.preview.subtitle}
                            </div>
                          </div>
                        </div>
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1"
                            onClick={() => openPreview(template)}
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            Preview
                          </Button>
                          <Button
                            size="sm"
                            variant={
                              template.isActive ? "destructive" : "default"
                            }
                            onClick={() => toggleTemplate(template.id)}
                          >
                            {template.isActive ? "Deactivate" : "Activate"}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className=" max-h-[90vh] overflow-y-auto">
          <DialogHeader className="no-print">
            <DialogTitle>Invoice Template Preview</DialogTitle>
            <DialogDescription>
              {selectedTemplate?.name ?? ""} - Preview with sample data
            </DialogDescription>
          </DialogHeader>
          {selectedTemplate && (
            <InvoicePreview template={selectedTemplate} settings={settings} />
          )}
          <div className="flex justify-end space-x-2 mt-4 no-print">
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>
              Close
            </Button>
            <Button onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
            {selectedTemplate && (
              <PDFDownloadLink
                document={
                  <PDFInvoice template={selectedTemplate} settings={settings} />
                }
                fileName={`invoice-${selectedTemplate.name}.pdf`}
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
        </DialogContent>
      </Dialog>
    </div>
  );
}
