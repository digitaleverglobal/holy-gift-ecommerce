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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Eye, Settings, Download, FileText, Printer } from "lucide-react";
import { PDFDownloadLink, pdf } from "@react-pdf/renderer";
import type { IInvoiceSettings } from "../types/invoice.types";
import { toast } from "sonner";
import { invoiceTemplates, sampleInvoiceData } from "../lib/invoice-data";
import PDFInvoice from "./PDFInvoice";
import InvoicePreview from "./InvoicePreview";
import { updateInvoiceSettings } from "../lib/api/invoiceSettings.api";

export default function InvoiceSettings({
  invoiceSettings,
}: {
  invoiceSettings: IInvoiceSettings;
}) {
  const [settings, setSettings] = useState<IInvoiceSettings>(invoiceSettings);

  // Initialize templates with correct active state based on current template_name
  const [templates, setTemplates] = useState(() =>
    invoiceTemplates.map((template) => ({
      ...template,
      isActive: template.id === invoiceSettings.template_name,
    }))
  );

  const [selectedTemplate, setSelectedTemplate] = useState<
    (typeof invoiceTemplates)[0] | null
  >(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const updateSetting = (key: keyof IInvoiceSettings, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const toggleTemplate = async (templateId: string) => {
    const template = templates.find((t) => t.id === templateId);
    if (!template) return;

    if (template.isActive) {
      // Deactivate current template
      setTemplates((prev) =>
        prev.map((t) => (t.id === templateId ? { ...t, isActive: false } : t))
      );

      // Update database to remove template_name
      await updateTemplateInSettings("");
    } else {
      // Activate new template and deactivate others
      setTemplates((prev) =>
        prev.map((t) => ({
          ...t,
          isActive: t.id === templateId,
        }))
      );

      // Update database with new template_name
      await updateTemplateInSettings(templateId);
    }
  };

  const updateTemplateInSettings = async (templateName: string) => {
    try {
      const updateData: Partial<IInvoiceSettings> = {
        template_name: templateName,
      };

      const response = await updateInvoiceSettings(updateData);
      setSettings((prev) => ({ ...prev, template_name: templateName }));
      toast.success(
        templateName
          ? `Template "${templateName}" activated`
          : "Template deactivated"
      );
    } catch (error) {
      toast.error("Failed to update template settings");
    }
  };

  const openPreview = (template: any) => {
    setSelectedTemplate(template);
    setPreviewOpen(true);
  };

  const handleSaveChanges = async () => {
    setIsSaving(true);
    try {
      const updateData: Partial<IInvoiceSettings> = {
        template_name: settings.template_name,
        pos_template: settings.pos_template,
        print_double: settings.print_double,
        alert_second_print: settings.alert_second_print,
        invoice_color: settings.invoice_color,
        order_prefix: settings.order_prefix,
        enable_logo: settings.enable_logo,
        enable_courier_name: settings.enable_courier_name,
        enable_barcode: settings.enable_barcode,
        enable_barcode_number: settings.enable_barcode_number,
        hide_customer_address: settings.hide_customer_address,
        show_invoice_serial: settings.show_invoice_serial,
        show_delivery_note: settings.show_delivery_note,
        show_packing_note: settings.show_packing_note,
        show_product_info: settings.show_product_info,
        show_product_sku: settings.show_product_sku,
        header_text: settings.header_text,
        footer_text: settings.footer_text,
        order_by: settings.order_by,
      };

      const response = await updateInvoiceSettings(updateData);
      setSettings(response.data);
      toast.success("Invoice settings updated successfully");
    } catch (error) {
      toast.error("Failed to update invoice settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePrint = async () => {
    if (!selectedTemplate) return;

    try {
      // Generate PDF blob
      const doc = (
        <PDFInvoice
          template={selectedTemplate}
          settings={settings}
          orderData={sampleInvoiceData}
        />
      );
      const blob = await pdf(doc).toBlob();

      // Create URL for the blob
      const blobUrl = URL.createObjectURL(blob);

      // Open the PDF in a new window and trigger print
      const printWindow = window.open(blobUrl);
      if (printWindow) {
        printWindow.onload = () => {
          printWindow.print();
          // Optionally close the window after printing
          printWindow.onafterprint = () => {
            printWindow.close();
            URL.revokeObjectURL(blobUrl);
          };
        };
      } else {
        toast.error("Failed to open print window");
      }
    } catch (error) {
      console.error("Print error:", error);
      toast.error("Failed to generate print preview");
    }
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white/70 border border-gray-200">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-semibold text-gray-900 flex items-center gap-1">
                <FileText /> Invoice Settings
              </h1>
            </div>
            <Button onClick={handleSaveChanges} disabled={isSaving}>
              <Settings className="h-4 w-4 mr-2" />
              {isSaving ? "Saving..." : "Save Changes"}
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
                    checked={settings.print_double}
                    onCheckedChange={(checked) =>
                      updateSetting("print_double", checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="second-print-alert">
                    Alert on Second Time Print
                  </Label>
                  <Switch
                    id="second-print-alert"
                    checked={settings.alert_second_print}
                    onCheckedChange={(checked) =>
                      updateSetting("alert_second_print", checked)
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="invoice-color">Invoice Color</Label>
                  <Input
                    id="invoice-color"
                    type="color"
                    value={settings.invoice_color || "#000000"}
                    onChange={(e) =>
                      updateSetting("invoice_color", e.target.value)
                    }
                    className="h-10"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="order-prefix">Order ID Prefix</Label>
                  <Input
                    id="order-prefix"
                    value={settings.order_prefix}
                    onChange={(e) =>
                      updateSetting("order_prefix", e.target.value)
                    }
                    placeholder="INV-"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>POS Invoice Settings</CardTitle>
                <CardDescription>
                  Configure POS invoice template style
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="pos-template">POS Invoice Template</Label>
                  <Select
                    value={settings.pos_template || "none"}
                    onValueChange={(value) =>
                      updateSetting(
                        "pos_template",
                        value === "none" ? "" : value
                      )
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select POS template style" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="style_1">Style 1</SelectItem>
                      <SelectItem value="style_2">Style 2</SelectItem>
                    </SelectContent>
                  </Select>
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
                  { key: "enable_logo", label: "Enable Logo" },
                  { key: "enable_courier_name", label: "Enable Courier Name" },
                  { key: "enable_barcode", label: "Enable Barcode" },
                  {
                    key: "enable_barcode_number",
                    label: "Enable Barcode Number",
                  },
                  {
                    key: "hide_customer_address",
                    label: "Hide Customer Address",
                  },
                  { key: "show_invoice_serial", label: "Show Invoice Serial" },
                  { key: "show_delivery_note", label: "Show Delivery Note" },
                  { key: "show_packing_note", label: "Show Packing Note" },
                  { key: "show_product_info", label: "Show Product Info" },
                  { key: "show_product_sku", label: "Show Product SKU" },
                ].map((option) => (
                  <div
                    key={option.key}
                    className="flex items-center justify-between"
                  >
                    <Label>{option.label}</Label>
                    <Switch
                      checked={Boolean(
                        settings[option.key as keyof IInvoiceSettings]
                      )}
                      onCheckedChange={(checked) =>
                        updateSetting(
                          option.key as keyof IInvoiceSettings,
                          checked
                        )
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
                    value={settings.header_text}
                    onChange={(e) =>
                      updateSetting("header_text", e.target.value)
                    }
                    placeholder="Enter header text..."
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="footer-text">Invoice Footer Text</Label>
                  <Textarea
                    id="footer-text"
                    value={settings.footer_text}
                    onChange={(e) =>
                      updateSetting("footer_text", e.target.value)
                    }
                    placeholder="Enter footer text..."
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="order-by">Multiple Invoice Order by</Label>
                  <Select
                    value={settings.order_by}
                    onValueChange={(value) => updateSetting("order_by", value)}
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
                            className="flex-1 bg-transparent"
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
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Invoice Template Preview</DialogTitle>
            <CardDescription>
              {selectedTemplate?.name ?? ""} - Preview with sample data
            </CardDescription>
          </DialogHeader>
          <div className="preview-content">
            {selectedTemplate && (
              <InvoicePreview
                template={selectedTemplate}
                settings={settings}
                orderData={sampleInvoiceData}
              />
            )}
          </div>
          <div className="flex justify-end space-x-2 mt-4">
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>
              Close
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
                    settings={settings}
                    orderData={sampleInvoiceData}
                  />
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
