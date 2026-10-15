import type { IPrintInvoiceData } from "./invoiceUtils";

/**
 * What the invoice barcode should encode, and the consignment printed above it.
 *
 * Steadfast receives our invoice id as its merchant invoice, so its hub
 * scanners resolve the invoice-id barcode. Pathao's scanners only know
 * Pathao's own consignment id, so Pathao parcels must carry that instead.
 */
export const getCourierBarcodeInfo = (data: IPrintInvoiceData) => {
  if (data.pathaoConsignmentId) {
    return {
      courierLabel: "Pathao",
      consignmentId: data.pathaoConsignmentId,
      barcodeValue: data.pathaoConsignmentId,
    };
  }
  if (data.steadfastConsignmentId) {
    return {
      courierLabel: "Steadfast",
      consignmentId: String(data.steadfastConsignmentId),
      barcodeValue: data.invoiceNumber,
    };
  }
  return { courierLabel: "", consignmentId: "", barcodeValue: data.invoiceNumber };
};
