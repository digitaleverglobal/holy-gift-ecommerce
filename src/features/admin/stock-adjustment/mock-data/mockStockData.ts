export interface StockAdjustment {
  id: string;
  date: string;
  items: number;
  addedBy: string;
  note: string;
  products: StockAdjustmentProduct[];
  createdAt: string;
  updatedAt: string;
}

export interface StockAdjustmentProduct {
  id: string;
  productId: string;
  name: string;
  variation: string;
  sku: string;
  available: number;
  adjustmentQuantity: number;
  adjustmentType: "addition" | "subtraction";
  note: string;
}

export const mockStockAdjustments: StockAdjustment[] = [
  {
    id: "SA001",
    date: "2025-08-26",
    items: 3,
    addedBy: "John Doe",
    note: "Monthly stock adjustment",
    products: [
      {
        id: "SAP001",
        productId: "1",
        name: "40 Pcs Arabian Attar Box",
        variation: "Simple",
        sku: "AAB-001",
        available: 150,
        adjustmentQuantity: 25,
        adjustmentType: "addition",
        note: "Received new stock",
      },
      {
        id: "SAP002",
        productId: "2",
        name: "High Power Led Flashlight",
        variation: "Simple",
        sku: "HPF-001",
        available: 75,
        adjustmentQuantity: 10,
        adjustmentType: "subtraction",
        note: "Damaged items removed",
      },
    ],
    createdAt: "2025-08-26T10:30:00Z",
    updatedAt: "2025-08-26T10:30:00Z",
  },
  {
    id: "SA002",
    date: "2025-08-25",
    items: 1,
    addedBy: "Jane Smith",
    note: "Inventory correction",
    products: [
      {
        id: "SAP003",
        productId: "3",
        name: "Bluetooth Headphones",
        variation: "Black",
        sku: "BH-001-BLK",
        available: 45,
        adjustmentQuantity: 5,
        adjustmentType: "addition",
        note: "Found missing stock",
      },
    ],
    createdAt: "2025-08-25T14:15:00Z",
    updatedAt: "2025-08-25T14:15:00Z",
  },
  {
    id: "SA003",
    date: "2025-08-24",
    items: 2,
    addedBy: "Mike Johnson",
    note: "Quality control adjustment",
    products: [
      {
        id: "SAP004",
        productId: "4",
        name: "Cotton T-Shirt",
        variation: "Medium - Blue",
        sku: "CTS-M-BLU",
        available: 120,
        adjustmentQuantity: 8,
        adjustmentType: "subtraction",
        note: "Quality issues",
      },
      {
        id: "SAP005",
        productId: "5",
        name: "Wireless Mouse",
        variation: "Simple",
        sku: "WM-001",
        available: 200,
        adjustmentQuantity: 15,
        adjustmentType: "addition",
        note: "Bulk purchase adjustment",
      },
    ],
    createdAt: "2025-08-24T09:45:00Z",
    updatedAt: "2025-08-24T09:45:00Z",
  },
];

// Mock products with current stock levels
export const mockProductsWithStock = [
  {
    id: "1",
    name: "40 Pcs Arabian Attar Box",
    image: "/arabian-attar-box.png",
    sku: "AAB-001",
    variation: "Simple",
    available: 150,
    unit: "Pcs",
  },
  {
    id: "2",
    name: "High Power Led Flashlight",
    image: "/led-flashlight.png",
    sku: "HPF-001",
    variation: "Simple",
    available: 75,
    unit: "Pcs",
  },
  {
    id: "3",
    name: "Bluetooth Headphones",
    image: "/bluetooth-headphones.png",
    sku: "BH-001-BLK",
    variation: "Black",
    available: 45,
    unit: "Pcs",
  },
  {
    id: "4",
    name: "Cotton T-Shirt",
    image: "/cotton-t-shirt.png",
    sku: "CTS-M-BLU",
    variation: "Medium - Blue",
    available: 120,
    unit: "Pcs",
  },
  {
    id: "5",
    name: "Wireless Mouse",
    image: "/wireless-mouse.png",
    sku: "WM-001",
    variation: "Simple",
    available: 200,
    unit: "Pcs",
  },
  {
    id: "6",
    name: "Medicine Organizer Box 2",
    image: "/medicine-organizer-box.png",
    sku: "MOB-002",
    variation: "Simple",
    available: -32,
    unit: "Pcs",
  },
];
