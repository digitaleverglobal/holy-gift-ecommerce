export interface Purchase {
  _id: string;
  invoice_number: string;
  supplier: {
    _id: string;
    name: string;
    email: string;
    phone: string;
  };
  purchase_date: string;
  products: Array<{
    product_id: string;
    name: string;
    image: string;
    variation: string;
    sku: string;
    unit_cost: number;
    purchase_unit: number;
    subtotal: number;
  }>;
  product_total: number;
  discount: number;
  supplier_payable_amount: number;
  supplier_paid_amount: number;
  supplier_due_now: number;
  supplier_total_due: number;
  other_cost: number;
  grand_total: number;
  payment_status: "paid" | "due" | "partial";
  status: "completed" | "pending" | "cancelled";
  note?: string;
  created_at: string;
  updated_at: string;
}

export interface PurchaseHistory {
  _id: string;
  purchase_id: string;
  purchase_invoice: string;
  supplier_name: string;
  payment_amount: number;
  payment_date: string;
  payment_method: "cash" | "bank" | "card" | "cheque";
  reference_number?: string;
  note?: string;
  created_by: string;
  created_at: string;
}

export interface Supplier {
  _id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  status: "active" | "inactive";
}

// Mock Suppliers
export const mockSuppliers: Supplier[] = [
  {
    _id: "1",
    name: "ABC Electronics Ltd",
    email: "contact@abcelectronics.com",
    phone: "+1234567890",
    address: "123 Business St, City",
    status: "active",
  },
  {
    _id: "2",
    name: "Global Tech Solutions",
    email: "info@globaltech.com",
    phone: "+1234567891",
    address: "456 Tech Ave, City",
    status: "active",
  },
  {
    _id: "3",
    name: "Premium Supplies Co",
    email: "sales@premiumsupplies.com",
    phone: "+1234567892",
    address: "789 Supply Rd, City",
    status: "active",
  },
];

// Mock Purchases
export const mockPurchases: Purchase[] = [
  {
    _id: "1",
    invoice_number: "PUR-2024-001",
    supplier: mockSuppliers[0],
    purchase_date: "2024-01-15",
    products: [
      {
        product_id: "1",
        name: "40 Pcs Arabian Attar Box",
        image: "/arabian-attar-box.png",
        variation: "Simple",
        sku: "AAB-001",
        unit_cost: 200,
        purchase_unit: 1,
        subtotal: 200,
      },
      {
        product_id: "2",
        name: "High Power Led Flashlight",
        image: "/led-flashlight.png",
        variation: "Simple",
        sku: "HPL-001",
        unit_cost: 300,
        purchase_unit: 2,
        subtotal: 600,
      },
    ],
    product_total: 800,
    discount: 50,
    supplier_payable_amount: 750,
    supplier_paid_amount: 500,
    supplier_due_now: 250,
    supplier_total_due: 250,
    other_cost: 25,
    grand_total: 775,
    payment_status: "partial",
    status: "completed",
    note: "First purchase order",
    created_at: "2024-01-15T10:00:00Z",
    updated_at: "2024-01-15T10:00:00Z",
  },
  {
    _id: "2",
    invoice_number: "PUR-2024-002",
    supplier: mockSuppliers[1],
    purchase_date: "2024-01-20",
    products: [
      {
        product_id: "3",
        name: "Bluetooth Headphones",
        image: "/bluetooth-headphones.png",
        variation: "Black",
        sku: "BH-001-BLK",
        unit_cost: 150,
        purchase_unit: 5,
        subtotal: 750,
      },
    ],
    product_total: 750,
    discount: 0,
    supplier_payable_amount: 750,
    supplier_paid_amount: 750,
    supplier_due_now: 0,
    supplier_total_due: 0,
    other_cost: 15,
    grand_total: 765,
    payment_status: "paid",
    status: "completed",
    created_at: "2024-01-20T14:30:00Z",
    updated_at: "2024-01-20T14:30:00Z",
  },
  {
    _id: "3",
    invoice_number: "PUR-2024-003",
    supplier: mockSuppliers[2],
    purchase_date: "2024-01-25",
    products: [
      {
        product_id: "4",
        name: "Cotton T-Shirt",
        image: "/cotton-t-shirt.png",
        variation: "Medium",
        sku: "CTS-001-M",
        unit_cost: 25,
        purchase_unit: 20,
        subtotal: 500,
      },
    ],
    product_total: 500,
    discount: 25,
    supplier_payable_amount: 475,
    supplier_paid_amount: 0,
    supplier_due_now: 475,
    supplier_total_due: 475,
    other_cost: 10,
    grand_total: 485,
    payment_status: "due",
    status: "pending",
    created_at: "2024-01-25T09:15:00Z",
    updated_at: "2024-01-25T09:15:00Z",
  },
];

// Mock Purchase History
export const mockPurchaseHistory: PurchaseHistory[] = [
  {
    _id: "1",
    purchase_id: "1",
    purchase_invoice: "PUR-2024-001",
    supplier_name: "ABC Electronics Ltd",
    payment_amount: 500,
    payment_date: "2024-01-15",
    payment_method: "bank",
    reference_number: "TXN-001",
    note: "Initial payment",
    created_by: "Admin User",
    created_at: "2024-01-15T10:30:00Z",
  },
  {
    _id: "2",
    purchase_id: "2",
    purchase_invoice: "PUR-2024-002",
    supplier_name: "Global Tech Solutions",
    payment_amount: 750,
    payment_date: "2024-01-20",
    payment_method: "cash",
    note: "Full payment on delivery",
    created_by: "Admin User",
    created_at: "2024-01-20T15:00:00Z",
  },
];

export interface PurchaseSummary {
  total_purchases: number;
  completed_purchases: number;
  pending_purchases: number;
  total_amount: number;
  paid_amount: number;
  due_amount: number;
}

export const mockPurchaseSummary: PurchaseSummary = {
  total_purchases: mockPurchases.length,
  completed_purchases: mockPurchases.filter((p) => p.status === "completed")
    .length,
  pending_purchases: mockPurchases.filter((p) => p.status === "pending").length,
  total_amount: mockPurchases.reduce((sum, p) => sum + p.grand_total, 0),
  paid_amount: mockPurchases.reduce(
    (sum, p) => sum + p.supplier_paid_amount,
    0
  ),
  due_amount: mockPurchases.reduce((sum, p) => sum + p.supplier_due_now, 0),
};

// Mock Products
export const mockProducts = [
  {
    id: "1",
    name: "40 Pcs Arabian Attar Box",
    image: "/arabian-attar-box.png",
    sku: "AAB-001",
    category: "Fragrance",
    brand: "Arabian Essence",
    variants: [],
  },
  {
    id: "2",
    name: "High Power Led Flashlight",
    image: "/led-flashlight.png",
    sku: "HPL-001",
    category: "Electronics",
    brand: "PowerTech",
    variants: [],
  },
  {
    id: "3",
    name: "Bluetooth Headphones",
    image: "/bluetooth-headphones.png",
    sku: "BH-001",
    category: "Electronics",
    brand: "SoundMax",
    variants: [
      {
        id: "3-1",
        sku: "BH-001-BLK",
        attributes: [{ name: "Color", value: "Black" }],
      },
      {
        id: "3-2",
        sku: "BH-001-WHT",
        attributes: [{ name: "Color", value: "White" }],
      },
    ],
  },
  {
    id: "4",
    name: "Cotton T-Shirt",
    image: "/cotton-t-shirt.png",
    sku: "CTS-001",
    category: "Clothing",
    brand: "ComfortWear",
    variants: [
      {
        id: "4-1",
        sku: "CTS-001-S",
        attributes: [{ name: "Size", value: "Small" }],
      },
      {
        id: "4-2",
        sku: "CTS-001-M",
        attributes: [{ name: "Size", value: "Medium" }],
      },
      {
        id: "4-3",
        sku: "CTS-001-L",
        attributes: [{ name: "Size", value: "Large" }],
      },
    ],
  },
  {
    id: "5",
    name: "Wireless Mouse",
    image: "/wireless-mouse.png",
    sku: "WM-001",
    category: "Electronics",
    brand: "TechGear",
    variants: [],
  },
];
