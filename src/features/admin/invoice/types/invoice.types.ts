export type ISettings = {
  printDouble: boolean;
  alertSecondPrint: boolean;
  invoiceColor: string;
  enableLogo: boolean;
  enableCourierName: boolean;
  enableBarcode: boolean;
  enableBarcodeNumber: boolean;
  hideCustomerAddress: boolean;
  showInvoiceSerial: boolean;
  showDeliveryNote: boolean;
  showPackingNote: boolean;
  showProductInfo: boolean;
  showProductSKU: boolean;
  orderBy: string;
  orderPrefix: string;
  headerText: string;
  footerText: string;
};

export interface IInvoiceSettings {
  _id?: string;
  template_name?: string;
  pos_template?: string;
  print_double: boolean;
  alert_second_print: boolean;
  invoice_color: string;
  order_prefix: string;
  enable_logo: boolean;
  enable_courier_name: boolean;
  enable_barcode: boolean;
  enable_barcode_number: boolean;
  hide_customer_address: boolean;
  show_invoice_serial: boolean;
  show_delivery_note: boolean;
  show_packing_note: boolean;
  show_product_info: boolean;
  show_product_sku: boolean;
  header_text: string;
  footer_text: string;
  order_by: "invoice_id" | "product_title";
  created_at?: Date;
  updated_at?: Date;
}

export type CreateInvoiceSettingsData = Omit<
  IInvoiceSettings,
  "_id" | "created_at" | "updated_at"
>;
export type UpdateInvoiceSettingsData = Partial<CreateInvoiceSettingsData>;
