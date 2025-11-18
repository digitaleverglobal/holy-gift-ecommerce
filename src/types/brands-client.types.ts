export interface IBrandWithProducts {
  id: string;
  title: string;
  slug: string;
  translation?: string;
  description?: string;
  image?: string;
  priority: number;
  status: "active" | "inactive";
  products: IProductSummary[];
  product_count: number;
  created_at: Date;
  updated_at: Date;
}

export interface IProductSummary {
  id: string;
  title: string;
  slug: string;
  images: string[];
  regular_price: number;
  special_price?: number;
  category?: string;
  status: string;
  created_at: Date;
}

export interface IBrandsResponse {
  status: boolean;
  message: string;
  data: {
    brands: IBrandWithProducts[];
    pagination: {
      current_page: number;
      total_pages: number;
      total_items: number;
      has_next_page: boolean;
      has_previous_page: boolean;
      limit: number;
    };
  };
}
