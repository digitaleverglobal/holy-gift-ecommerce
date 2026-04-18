// "use client";

// import { useState } from "react";
// import {
//   Table,
//   TableBody,
//   TableCell,
//   TableHead,
//   TableHeader,
//   TableRow,
// } from "@/components/ui/table";
// import { Button } from "@/components/ui/button";
// import {
//   Dialog,
//   DialogContent,
//   DialogHeader,
//   DialogTitle,
// } from "@/components/ui/dialog";
// import { Badge } from "@/components/ui/badge";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import {
//   Printer,
//   Eye,
//   Package,
//   User,
//   Phone,
//   MapPin,
//   Calendar,
//   DollarSign,
// } from "lucide-react";
// import { toast } from "sonner";
// import { IPrintInvoiceData } from "../lib/invoiceUtils";
// import { IInvoiceSettings } from "../types/invoice.types";
// import { printInvoice } from "../lib/printInvoice";
// import { getLastPackagingNoteForInvoice } from "../server/getLastPackagingNoteForInvoice";

// // Mock data for demonstration
// const mockOrders = [
//   {
//     _id: "order1",
//     orderNumber: "ORD-2024-001",
//     createdAt: "2024-01-15T10:30:00Z",
//     status: "processing",
//     total: 299.99,
//     subtotal: 249.99,
//     tax: 25.0,
//     shippingCost: 25.0,
//     discount: 0,
//     items: [
//       {
//         name: "Premium Cotton T-Shirt",
//         description: "Comfortable cotton t-shirt",
//         sku: "TSH-001",
//         quantity: 2,
//         price: 49.99,
//       },
//       {
//         name: "Wireless Headphones",
//         description: "Bluetooth headphones with noise cancellation",
//         sku: "HP-001",
//         quantity: 1,
//         price: 149.99,
//       },
//     ],
//     shippingAddress: {
//       fullName: "John Doe",
//       phoneNumber: "+1-555-0123",
//       street: "123 Main Street",
//       city: "Anytown",
//       state: "CA",
//       zipCode: "12345",
//       country: "USA",
//     },
//     paymentMethod: "Credit Card",
//     paymentStatus: "paid",
//   },
// ];

// // Default invoice settings
// const defaultInvoiceSettings: IInvoiceSettings = {
//   template_name: "modern", // NEW: Use template-based invoice design
//   print_double: false,
//   alert_second_print: true,
//   invoice_color: "#333333",
//   order_prefix: "ORD",
//   enable_logo: false,
//   enable_courier_name: true,
//   enable_barcode: true,
//   enable_barcode_number: true,
//   hide_customer_address: false,
//   show_invoice_serial: true,
//   show_delivery_note: true,
//   show_packing_note: false,
//   show_product_info: true,
//   show_product_sku: true,
//   header_text: "Holy Gift E-commerce",
//   footer_text: "Thank you for your business!",
//   order_by: "invoice_id",
// };

// const OptimizedOrderTable = () => {
//   const [selectedOrder, setSelectedOrder] = useState<any>(null);
//   const [orders] = useState(mockOrders);

//   const formatCurrency = (amount: number): string => {
//     return new Intl.NumberFormat("en-US", {
//       style: "currency",
//       currency: "USD",
//     }).format(amount);
//   };

//   const getStatusColor = (status: string): string => {
//     const statusColors: Record<string, string> = {
//       pending: "bg-yellow-100 text-yellow-800",
//       processing: "bg-blue-100 text-blue-800",
//       shipped: "bg-green-100 text-green-800",
//       delivered: "bg-green-500 text-white",
//       cancelled: "bg-red-100 text-red-800",
//     };
//     return statusColors[status.toLowerCase()] || "bg-gray-100 text-gray-800";
//   };

//   const handlePrintInvoice = (order: any) => {
//     try {
//        const packagingNotes = await getLastPackagingNoteForInvoice(
//             orderData.invoiceId || ""
//           );
//       const invoiceData: IPrintInvoiceData = {
//         orderNumber: order.orderNumber || order._id,
//         invoiceNumber: `INV-${order.orderNumber || order._id}`,
//         orderDate: order.createdAt,
//         customer: {
//           name: order.shippingAddress?.fullName || "Guest Customer",
//           phone: order.shippingAddress?.phoneNumber || "",
//           email: "",
//           address: `${order.shippingAddress?.street}, ${order.shippingAddress?.city}, ${order.shippingAddress?.state} ${order.shippingAddress?.zipCode}`,
//           district: order.shippingAddress?.state || "",
//         },
//         items:
//           order.items?.map((item: any) => ({
//             name: item.name,
//             sku: item.sku || "",
//             quantity: item.quantity,
//             unitPrice: item.price,
//             total: item.price * item.quantity,
//           })) || [],
//         subtotal: order.subtotal,
//         shippingCharge: order.shippingCost || 0,
//         discount: order.discount || 0,
//         total: order.total,
//         paid: order.amount_paid || 0,
//         dueAmount: order.dueAmount || 0,
//         paymentMethod: order.paymentMethod || "Not specified",
//         paymentStatus: order.paymentStatus || "pending",
//         orderNote: "",
//         staffNote: "",
//         courierName: "Standard Delivery",

//       };

//       printInvoice(invoiceData, defaultInvoiceSettings);
//       toast.success("Invoice sent to printer successfully!");
//     } catch (error) {
//       console.error("Error printing invoice:", error);
//       toast.error("Failed to print invoice. Please try again.");
//     }
//   };

//   return (
//     <div className="container mx-auto p-6">
//       <Card>
//         <CardHeader>
//           <CardTitle className="flex items-center gap-2">
//             <Package className="h-6 w-6" />
//             Optimized Order Management
//           </CardTitle>
//         </CardHeader>
//         <CardContent>
//           <div className="rounded-md border">
//             <Table>
//               <TableHeader>
//                 <TableRow>
//                   <TableHead>Order ID</TableHead>
//                   <TableHead>Customer</TableHead>
//                   <TableHead>Date</TableHead>
//                   <TableHead>Items</TableHead>
//                   <TableHead>Total</TableHead>
//                   <TableHead>Status</TableHead>
//                   <TableHead>Actions</TableHead>
//                 </TableRow>
//               </TableHeader>
//               <TableBody>
//                 {orders.map((order) => (
//                   <TableRow key={order._id}>
//                     <TableCell className="font-medium">
//                       {order.orderNumber}
//                     </TableCell>
//                     <TableCell>
//                       <div className="flex flex-col">
//                         <span className="font-medium">
//                           {order.shippingAddress?.fullName || "Guest"}
//                         </span>
//                         <span className="text-sm text-gray-500">
//                           {order.shippingAddress?.phoneNumber || "No phone"}
//                         </span>
//                       </div>
//                     </TableCell>
//                     <TableCell>
//                       {new Date(order.createdAt).toLocaleDateString()}
//                     </TableCell>
//                     <TableCell>{order.items?.length || 0} items</TableCell>
//                     <TableCell>{formatCurrency(order.total)}</TableCell>
//                     <TableCell>
//                       <Badge className={getStatusColor(order.status)}>
//                         {order.status}
//                       </Badge>
//                     </TableCell>
//                     <TableCell>
//                       <div className="flex items-center gap-2">
//                         <Button
//                           variant="outline"
//                           size="sm"
//                           onClick={() => setSelectedOrder(order)}
//                         >
//                           <Eye className="h-4 w-4 mr-1" />
//                           View
//                         </Button>
//                         <Button
//                           variant="outline"
//                           size="sm"
//                           onClick={() => handlePrintInvoice(order)}
//                         >
//                           <Printer className="h-4 w-4 mr-1" />
//                           Print
//                         </Button>
//                       </div>
//                     </TableCell>
//                   </TableRow>
//                 ))}
//               </TableBody>
//             </Table>
//           </div>
//         </CardContent>
//       </Card>

//       {/* Order Details Modal */}
//       <Dialog
//         open={!!selectedOrder}
//         onOpenChange={() => setSelectedOrder(null)}
//       >
//         <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
//           <DialogHeader>
//             <DialogTitle>Order Details</DialogTitle>
//           </DialogHeader>

//           {selectedOrder && (
//             <div className="space-y-6">
//               <Card>
//                 <CardHeader>
//                   <CardTitle className="flex items-center gap-2">
//                     <User className="h-5 w-5" />
//                     Customer Information
//                   </CardTitle>
//                 </CardHeader>
//                 <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                   <div className="space-y-2">
//                     <div className="flex items-center gap-2">
//                       <User className="h-4 w-4" />
//                       <span>
//                         {selectedOrder.shippingAddress?.fullName ||
//                           "Guest Customer"}
//                       </span>
//                     </div>
//                     <div className="flex items-center gap-2">
//                       <Phone className="h-4 w-4" />
//                       <span>
//                         {selectedOrder.shippingAddress?.phoneNumber || "N/A"}
//                       </span>
//                     </div>
//                     <div className="flex items-center gap-2">
//                       <MapPin className="h-4 w-4" />
//                       <span className="text-sm">
//                         {selectedOrder.shippingAddress?.street},{" "}
//                         {selectedOrder.shippingAddress?.city},{" "}
//                         {selectedOrder.shippingAddress?.state}{" "}
//                         {selectedOrder.shippingAddress?.zipCode}
//                       </span>
//                     </div>
//                   </div>
//                   <div className="space-y-2">
//                     <div className="flex items-center gap-2">
//                       <Calendar className="h-4 w-4" />
//                       <span>
//                         Order Date:{" "}
//                         {new Date(selectedOrder.createdAt).toLocaleDateString()}
//                       </span>
//                     </div>
//                     <div className="flex items-center gap-2">
//                       <DollarSign className="h-4 w-4" />
//                       <span>Total: {formatCurrency(selectedOrder.total)}</span>
//                     </div>
//                     <Badge className={getStatusColor(selectedOrder.status)}>
//                       {selectedOrder.status}
//                     </Badge>
//                   </div>
//                 </CardContent>
//               </Card>

//               <Card>
//                 <CardHeader>
//                   <CardTitle>Order Items</CardTitle>
//                 </CardHeader>
//                 <CardContent>
//                   <Table>
//                     <TableHeader>
//                       <TableRow>
//                         <TableHead>Product</TableHead>
//                         <TableHead>SKU</TableHead>
//                         <TableHead>Quantity</TableHead>
//                         <TableHead>Price</TableHead>
//                         <TableHead>Total</TableHead>
//                       </TableRow>
//                     </TableHeader>
//                     <TableBody>
//                       {selectedOrder.items?.map((item: any, index: number) => (
//                         <TableRow key={index}>
//                           <TableCell>
//                             <div className="flex flex-col">
//                               <span className="font-medium">{item.name}</span>
//                               {item.description && (
//                                 <span className="text-sm text-gray-500">
//                                   {item.description}
//                                 </span>
//                               )}
//                             </div>
//                           </TableCell>
//                           <TableCell>{item.sku || "N/A"}</TableCell>
//                           <TableCell>{item.quantity}</TableCell>
//                           <TableCell>{formatCurrency(item.price)}</TableCell>
//                           <TableCell>
//                             {formatCurrency(item.price * item.quantity)}
//                           </TableCell>
//                         </TableRow>
//                       ))}
//                     </TableBody>
//                   </Table>

//                   <div className="mt-4 space-y-2 border-t pt-4">
//                     <div className="flex justify-between">
//                       <span>Subtotal:</span>
//                       <span>{formatCurrency(selectedOrder.subtotal)}</span>
//                     </div>
//                     {selectedOrder.discount > 0 && (
//                       <div className="flex justify-between">
//                         <span>Discount:</span>
//                         <span>-{formatCurrency(selectedOrder.discount)}</span>
//                       </div>
//                     )}
//                     {selectedOrder.tax > 0 && (
//                       <div className="flex justify-between">
//                         <span>Tax:</span>
//                         <span>{formatCurrency(selectedOrder.tax)}</span>
//                       </div>
//                     )}
//                     {selectedOrder.shippingCost > 0 && (
//                       <div className="flex justify-between">
//                         <span>Shipping:</span>
//                         <span>
//                           {formatCurrency(selectedOrder.shippingCost)}
//                         </span>
//                       </div>
//                     )}
//                     <div className="flex justify-between font-bold text-lg border-t pt-2">
//                       <span>Total:</span>
//                       <span>{formatCurrency(selectedOrder.total)}</span>
//                     </div>
//                   </div>
//                 </CardContent>
//               </Card>

//               <div className="flex justify-end gap-2">
//                 <Button
//                   variant="outline"
//                   onClick={() => handlePrintInvoice(selectedOrder)}
//                 >
//                   <Printer className="h-4 w-4 mr-2" />
//                   Print Invoice
//                 </Button>
//                 <Button onClick={() => setSelectedOrder(null)}>Close</Button>
//               </div>
//             </div>
//           )}
//         </DialogContent>
//       </Dialog>
//     </div>
//   );
// };

// export default OptimizedOrderTable;
