export type ICategory = {
  _id?: string;
  title: string;
  slug: string;
  parent_category?: string | null;
  short_description?: string;
  description?: string;
  image_url?: string;
  // Hero banner for /categories/[slug]
  banner_image?: string | null;
  banner_title?: string | null;
  banner_subtitle?: string | null;
  createdAt?: string;
  updatedAt?: string;
  productCount?: number;
};

export type ICategoriesResponse = {
  success: boolean;
  data: {
    categories: ICategory[];
  };
};
