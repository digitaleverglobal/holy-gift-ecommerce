import { generateStyle1InvoiceHTML } from "../templates/style_1_Template";
import { IInvoiceSettings } from "../types/invoice.types";
import { generateTemplateHTML, IPrintInvoiceData } from "./invoiceUtils";
import { loadJsBarcode } from "./loadJsBarcode";

export const printInvoice = (
  invoiceData: IPrintInvoiceData,
  settings: IInvoiceSettings,
  feature: "invoice" | "pos" = "invoice"
): void => {
  console.log("Print Invoice Data:", invoiceData);
  loadJsBarcode()
    .then(() => {
      let htmlContent = "";
      if (feature === "pos") {
        htmlContent = generateTemplateHTML(
          settings.pos_template || "style_1",
          invoiceData,
          settings
        );
      } else {
        htmlContent = settings.template_name
          ? generateTemplateHTML(settings.template_name, invoiceData, settings)
          : generateStyle1InvoiceHTML(invoiceData, settings);
      }

      // Direct print without modal
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.onload = () => {
          setTimeout(() => {
            printWindow.print();
            // printWindow.close(); // Removed - keep tab open for user to view invoices
          }, 1000); // Increased timeout for barcode generation
        };
      }
    })
    .catch(() => {
      // Fallback without barcode if JsBarcode fails to load
      const htmlContent = generateStyle1InvoiceHTML(invoiceData, {
        ...settings,
        enable_barcode: false,
      });

      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.onload = () => {
          setTimeout(() => {
            printWindow.print();
            // printWindow.close(); // Removed - keep tab open for user to view invoices
          }, 500);
        };
      }
    });
};
