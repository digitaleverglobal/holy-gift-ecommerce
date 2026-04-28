export interface Product {
  _id: string;
  title: string;
  SKU: string;
  special_price: number;
  costPrice: number;
  category: string;
  stock: number;
  regular_price: number;
  product_id: {
    _id: string;
    title: string;
    category_id: { _id: string; title: string; slug: string };
    brand: { _id: string; title: string };
  };
  variant_type: "base" | "variant";
}

export interface SelectedProduct extends Product {
  unitsSold: number;
  sellingPrice: number;
  totalRevenue: number;
  totalCost: number;
  adjustedCost?: number; // Cost after considering returns (20% returned = only 80% cost)
  profit: number;
  adjustedProfit?: number; // Profit after considering returns and adjusted cost
  returnAmount?: number;
}

export interface ProfitLossSummary {
  date: string;
  totalProducts: number;
  totalRevenue: number;
  adjustedRevenue: number;
  returnAmount: number;
  totalCost: number;
  totalProfit: number;
  profitMargin: number;
  products: SelectedProduct[];
  marketingSpends: number;
  otherExpenses: number;
  returnPercentage: number;
}
