// // Demo: How to use the reusable print invoice function
// import { IPrintInvoiceData } from "../lib/invoiceUtils";
// import { IInvoiceSettings } from "../types/invoice.types";
// import { printInvoice } from "./printInvoice";

// // Example usage of the reusable print function
// export const printInvoiceDemo = () => {
//   // Sample invoice data
//   const sampleInvoiceData: IPrintInvoiceData = {
//     orderNumber: "ORD-2024-001",
//     invoiceNumber: "INV-2024-001",
//     orderDate: new Date().toISOString(),
//     customer: {
//       name: "Ahmed Rahman",
//       phone: "+880 1712-345678",
//       email: "ahmed.rahman@example.com",
//       address: "House 25, Road 7, Dhanmondi",
//       district: "Dhaka",
//       thana: "Dhanmondi",
//     },
//     items: [
//       {
//         name: "Premium Cotton T-Shirt",
//         sku: "TSH-001",
//         quantity: 2,
//         unitPrice: 49.99,
//         total: 99.98,
//       },
//       {
//         name: "Wireless Headphones",
//         sku: "HP-001",
//         quantity: 1,
//         unitPrice: 149.99,
//         total: 149.99,
//       },
//     ],
//     subtotal: 249.97,
//     shippingCharge: 25.0,
//     discount: 24.99,
//     total: 249.98,
//     paymentMethod: "Credit Card",
//     paymentStatus: "paid",
//     orderNote: "Please handle with care",
//     staffNote: "Priority customer",
//     courierName: "Express Delivery",
//     siteConfig: {
//       customer_support_number: "+880 17 195 50005",
//       whatsapp_number: "+880 17 195 50005",
//       office_address: "Uttara-11, Dhaka, Bangladesh",
//     },
//   };

//   // Sample invoice settings
//   const sampleSettings: IInvoiceSettings = {
//     print_double: false,
//     alert_second_print: true,
//     invoice_color: "#2563eb",
//     order_prefix: "ORD",
//     enable_logo: true,
//     enable_courier_name: true,
//     enable_barcode: true,
//     enable_barcode_number: true,
//     hide_customer_address: false,
//     show_invoice_serial: true,
//     show_delivery_note: true,
//     show_packing_note: false,
//     show_product_info: true,
//     show_product_sku: true,
//     header_text: "Holy Gift E-commerce",
//     footer_text: "Thank you for choosing us!",
//     order_by: "invoice_id",
//   };

//   // This is how you use the reusable print function
//   // Just call: printInvoice(invoiceData, settings)
//   printInvoice(sampleInvoiceData, sampleSettings);
// };

// /*
// USAGE EXAMPLE:

// // In any component, you can now use:
// import { printInvoice, IInvoiceSettings, IPrintInvoiceData } from "../lib/invoiceUtils";

// const MyComponent = () => {
//   const handlePrint = (orderData: any) => {
//     // Transform your order data to the required format
//     const invoiceData: IPrintInvoiceData = {
//       orderNumber: orderData.orderNumber,
//       invoiceNumber: `INV-${orderData.orderNumber}`,
//       orderDate: orderData.createdAt,
//       customer: {
//         name: orderData.customer.name,
//         phone: orderData.customer.phone,
//         email: orderData.customer.email,
//         address: orderData.customer.address,
//         district: orderData.customer.district
//       },
//       items: orderData.items.map(item => ({
//         name: item.name,
//         sku: item.sku,
//         quantity: item.quantity,
//         unitPrice: item.price,
//         total: item.price * item.quantity
//       })),
//       subtotal: orderData.subtotal,
//       shippingCharge: orderData.shipping,
//       discount: orderData.discount,
//       total: orderData.total,
//       paymentMethod: orderData.paymentMethod,
//       paymentStatus: orderData.paymentStatus,
//       orderNote: orderData.notes,
//       staffNote: orderData.staffNotes,
//       courierName: orderData.courier
//     };

//     // Get your settings (from database, config, or defaults)
//     const settings: IInvoiceSettings = {
//       // Your settings here
//     };

//     // Print the invoice - that's it!
//     printInvoice(invoiceData, settings);
//   };

//   return (
//     <button onClick={() => handlePrint(myOrderData)}>
//       Print Invoice
//     </button>
//   );
// };
// */
