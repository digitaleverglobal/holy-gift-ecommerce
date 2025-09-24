export interface Product {
  _id: string;
  title: string;
  SKU: string;
  special_price: number;
  costPrice: number;
  category: string;
  stock: number;
}

export interface SelectedProduct extends Product {
  unitsSold: number;
  sellingPrice: number;
  totalRevenue: number;
  totalCost: number;
  profit: number;
}

export interface ProfitLossSummary {
  date: string;
  totalProducts: number;
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  profitMargin: number;
  products: SelectedProduct[];
  marketingSpends: number;
  otherExpenses: number;
}
