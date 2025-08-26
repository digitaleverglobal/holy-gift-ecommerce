export const mockProducts = [
  {
    id: "1",
    name: "40 Pcs Arabian Attar Box",
    image: "/arabian-attar-box.png",
    sku: "AAB-001",
    category: "Fragrance",
    variants: [
      {
        id: "1-1",
        sku: "AAB-001-S",
        attributes: [
          { name: "Size", value: "Small" },
          { name: "Color", value: "Gold" },
        ],
      },
      {
        id: "1-2",
        sku: "AAB-001-L",
        attributes: [
          { name: "Size", value: "Large" },
          { name: "Color", value: "Silver" },
        ],
      },
    ],
  },
  {
    id: "2",
    name: "High Power Led Flashlight",
    image: "/led-flashlight.png",
    sku: "HPF-002",
    category: "Electronics",
  },
  {
    id: "3",
    name: "Wireless Bluetooth Headphones",
    image: "/bluetooth-headphones.png",
    sku: "WBH-003",
    category: "Electronics",
    variants: [
      {
        id: "3-1",
        sku: "WBH-003-BLK",
        attributes: [{ name: "Color", value: "Black" }],
      },
      {
        id: "3-2",
        sku: "WBH-003-WHT",
        attributes: [{ name: "Color", value: "White" }],
      },
      {
        id: "3-3",
        sku: "WBH-003-BLU",
        attributes: [{ name: "Color", value: "Blue" }],
      },
    ],
  },
  {
    id: "4",
    name: "Premium Cotton T-Shirt",
    image: "/cotton-t-shirt.png",
    sku: "PCT-004",
    category: "Clothing",
    variants: [
      {
        id: "4-1",
        sku: "PCT-004-S-RED",
        attributes: [
          { name: "Size", value: "Small" },
          { name: "Color", value: "Red" },
        ],
      },
      {
        id: "4-2",
        sku: "PCT-004-M-RED",
        attributes: [
          { name: "Size", value: "Medium" },
          { name: "Color", value: "Red" },
        ],
      },
      {
        id: "4-3",
        sku: "PCT-004-L-BLU",
        attributes: [
          { name: "Size", value: "Large" },
          { name: "Color", value: "Blue" },
        ],
      },
    ],
  },
];

export const mockSuppliers = [
  {
    id: "1",
    name: "ABC Electronics Ltd.",
    email: "contact@abcelectronics.com",
    phone: "+1234567890",
    address: "123 Business Street, City, State",
  },
  {
    id: "2",
    name: "Global Fragrance Co.",
    email: "orders@globalfragrance.com",
    phone: "+1234567891",
    address: "456 Commerce Ave, City, State",
  },
  {
    id: "3",
    name: "Fashion Forward Suppliers",
    email: "supply@fashionforward.com",
    phone: "+1234567892",
    address: "789 Trade Blvd, City, State",
  },
  {
    id: "4",
    name: "Tech Components Inc.",
    email: "sales@techcomponents.com",
    phone: "+1234567893",
    address: "321 Industrial Park, City, State",
  },
];
