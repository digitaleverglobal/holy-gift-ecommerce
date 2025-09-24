import {
  COURIERS,
  IOrder,
  IOrderItem,
  ORDER_SOURCES,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from "../../orders/types/orderType";

// Mock product variants for reference
const mockProductVariants = [
  {
    _id: "507f1f77bcf86cd799439011",
    name: "iPhone 15 Pro - 128GB",
    sku: "IPH15P-128",
  },
  {
    _id: "507f1f77bcf86cd799439012",
    name: "Samsung Galaxy S24 - 256GB",
    sku: "SGS24-256",
  },
  {
    _id: "507f1f77bcf86cd799439013",
    name: 'MacBook Air M3 - 13"',
    sku: "MBA-M3-13",
  },
  {
    _id: "507f1f77bcf86cd799439014",
    name: "AirPods Pro 2nd Gen",
    sku: "APP-2ND",
  },
  {
    _id: "507f1f77bcf86cd799439015",
    name: 'iPad Pro 12.9" - 512GB',
    sku: "IPP-129-512",
  },
  {
    _id: "507f1f77bcf86cd799439016",
    name: "Apple Watch Series 9",
    sku: "AWS9-45",
  },
  {
    _id: "507f1f77bcf86cd799439017",
    name: "Sony WH-1000XM5",
    sku: "SONY-WH1000XM5",
  },
  {
    _id: "507f1f77bcf86cd799439018",
    name: "Dell XPS 13 Laptop",
    sku: "DELL-XPS13",
  },
];

// Generate mock order items
const generateMockOrderItems = (
  orderId: string,
  itemCount = 2
): IOrderItem[] => {
  const items: IOrderItem[] = [];

  for (let i = 0; i < itemCount; i++) {
    const product =
      mockProductVariants[
        Math.floor(Math.random() * mockProductVariants.length)
      ];
    const quantity = Math.floor(Math.random() * 3) + 1;
    const unitPrice = Math.floor(Math.random() * 100000) + 10000; // 100-1000 BDT in paisa
    const subtotal = quantity * unitPrice;
    const discountAmount = Math.random() > 0.7 ? Math.floor(subtotal * 0.1) : 0;
    const grandTotal = subtotal - discountAmount;

    items.push({
      _id: `item_${orderId}_${i}`,
      order_id: orderId,
      product_variant_id: product._id,
      quantity,
      unit_price: unitPrice,
      subtotal,
      discount_type: discountAmount > 0 ? "amount" : "none",
      discount_amount: discountAmount,
      grand_total: grandTotal,
    });
  }

  return items;
};

// Generate mock orders
export const generateMockOrders = (
  count = 20
): (IOrder & { items: IOrderItem[] })[] => {
  const orders: (IOrder & { items: IOrderItem[] })[] = [];

  const customerNames = [
    "Ahmed Rahman",
    "Fatima Khan",
    "Mohammad Ali",
    "Ayesha Begum",
    "Karim Hassan",
    "Nadia Islam",
    "Rashid Ahmed",
    "Salma Khatun",
    "Omar Farooq",
    "Zara Sheikh",
    "Imran Hossain",
    "Ruma Akter",
    "Tariq Mahmud",
    "Nasreen Sultana",
    "Fahim Uddin",
  ];

  const districts = [
    "Dhaka",
    "Chittagong",
    "Sylhet",
    "Rajshahi",
    "Khulna",
    "Barisal",
    "Rangpur",
    "Mymensingh",
    "Comilla",
    "Gazipur",
    "Narayanganj",
    "Jessore",
    "Bogra",
  ];

  for (let i = 0; i < count; i++) {
    const orderId = `order_${Date.now()}_${i}`;
    const items = generateMockOrderItems(
      orderId,
      Math.floor(Math.random() * 4) + 1
    );
    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    const totalDiscount = items.reduce(
      (sum, item) => sum + (item.discount_amount || 0),
      0
    );
    const shippingCharge = Math.floor(Math.random() * 15000) + 5000; // 50-200 BDT
    const grandTotal = subtotal - totalDiscount + shippingCharge;
    const advancePayment =
      Math.random() > 0.5 ? Math.floor(grandTotal * 0.3) : 0;
    const dueAmount = grandTotal - advancePayment;

    const createdAt = new Date(
      Date.now() - Math.floor(Math.random() * 30 * 24 * 60 * 60 * 1000)
    );

    orders.push({
      _id: orderId,
      // name: customerNames[Math.floor(Math.random() * customerNames.length)],
      // phone: `01${Math.floor(Math.random() * 900000000) + 100000000}`,
      // email: Math.random() > 0.6 ? `customer${i}@example.com` : undefined,
      shipping_address: `House ${Math.floor(Math.random() * 100) + 1}, Road ${
        Math.floor(Math.random() * 20) + 1
      }, ${districts[Math.floor(Math.random() * districts.length)]}`,
      district: districts[Math.floor(Math.random() * districts.length)],
      order_type: "online", // Add a valid order_type value according to your IOrder type
      order_source:
        ORDER_SOURCES[Math.floor(Math.random() * ORDER_SOURCES.length)],
      order_status:
        ORDER_STATUSES[Math.floor(Math.random() * ORDER_STATUSES.length)],
      payment_method:
        PAYMENT_METHODS[Math.floor(Math.random() * PAYMENT_METHODS.length)],
      payment_status:
        PAYMENT_STATUSES[Math.floor(Math.random() * PAYMENT_STATUSES.length)],
      invoice_id: `INV-${String(i + 1).padStart(6, "0")}`,
      order_note: Math.random() > 0.7 ? "Please handle with care" : undefined,
      staff_note: Math.random() > 0.8 ? "Priority customer" : undefined,
      courier:
        Math.random() > 0.3
          ? COURIERS[Math.floor(Math.random() * COURIERS.length)]
          : undefined,
      courier_status: Math.random() > 0.5 ? "picked_up" : "pending",
      shipping_charge: shippingCharge,
      subtotal,
      discount_amount: totalDiscount,
      discount_type: totalDiscount > 0 ? "amount" : "none",
      grand_total: grandTotal,
      advance_payment: advancePayment,
      due_amount: dueAmount,
      createdAt,
      updatedAt: createdAt,
      items,
    });
  }

  return orders.sort(
    (a, b) =>
      new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
  );
};

// Sample invoice data for preview
export const sampleInvoiceData = {
  orderNumber: "INV-000001",
  invoiceNumber: "INV-000001",
  orderDate: new Date().toISOString(),
  customer: {
    name: "Ahmed Rahman",
    email: "ahmed.rahman@example.com",
    phone: "+880 1712-345678",
    shipping_address: "House 25, Road 7, Dhanmondi, Dhaka-1205",
  },
  company: {
    name: "Your Company Name",
    shipping_address:
      "Company shipping_address Line 1\nCompany shipping_address Line 2",
    phone: "+880 1700-000000",
    email: "info@yourcompany.com",
    website: "www.yourcompany.com",
    // logo: "https://cdn.pixabay.com/photo/2017/03/16/21/18/logo-2150297_1280.png",
  },
  products: [
    {
      id: "1",
      name: "iPhone 15 Pro - 128GB",
      sku: "IPH15P-128",
      quantity: 1,
      price: 120000, // 1200 BDT in paisa
      total: 120000,
    },
    {
      id: "2",
      name: "AirPods Pro 2nd Gen",
      sku: "APP-2ND",
      quantity: 2,
      price: 25000, // 250 BDT in paisa
      total: 50000,
    },
  ],
  subtotal: 170000, // 1700 BDT in paisa
  tax: 0,
  shipping: 10000, // 100 BDT in paisa
  discount: 5000, // 50 BDT in paisa
  total: 175000, // 1750 BDT in paisa
  barcode: "BARCODE-INV-000001",
  notes: {
    delivery: "Standard delivery within 3-5 business days",
    packing: "Pack items securely to prevent damage",
    staff: "Customer requested express shipping",
  },
};

// Export mock orders instance
export const mockOrders = generateMockOrders(25);
