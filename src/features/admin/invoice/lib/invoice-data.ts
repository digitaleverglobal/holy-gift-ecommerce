export const invoiceTemplates = [
  {
    id: "style_1",
    name: "Style 1",
    description: "Professional invoice with green accent and clean layout",
    size: "A4",
    type: "standard",
    isActive: false,
    preview: {
      title: "INVOICE",
      subtitle: "Professional",
      bgColor: "bg-green-50",
      textColor: "text-green-800",
      lineColor: "bg-green-300",
    },
  },
];

export const sampleInvoiceData = {
  orderNumber: "kf-ORD-001234",
  invoiceNumber: "INV-001234",
  orderDate: "2025-01-20",
  customer: {
    name: "John Smith",
    email: "john.smith@email.com",
    phone: "+1 (555) 123-4567",
    address: "123 Main Street, Suite 100\nNew York, NY 10001",
  },
  company: {
    name: "Your Company Name",
    address: "456 Business Ave\nBusiness City, BC 12345",
    phone: "+1 (555) 987-6543",
    email: "contact@company.com",
    logo: "/logo.png",
  },
  products: [
    {
      id: "1",
      name: "Wireless Bluetooth Headphones",
      sku: "WBH-001",
      quantity: 2,
      price: 89.99,
      total: 179.98,
    },
    {
      id: "2",
      name: "USB-C Charging Cable",
      sku: "UCC-002",
      quantity: 1,
      price: 19.99,
      total: 19.99,
    },
    {
      id: "3",
      name: "Phone Case - Clear",
      sku: "PC-003",
      quantity: 3,
      price: 15.99,
      total: 47.97,
    },
  ],
  subtotal: 247.94,
  tax: 24.79,
  shipping: 9.99,
  discount: 15.0,
  total: 267.72,
  paymentMethod: "Credit Card",
  barcode: "1234567890123",
  notes: {
    delivery: "Please deliver between 9 AM - 5 PM",
    packing: "Handle with care - contains electronics",
    staff: "Customer requested express shipping",
  },
};
