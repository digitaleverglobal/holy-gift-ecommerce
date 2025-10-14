export type ICategory = {
  _id?: string;
  title: string;
  slug: string;
  parent_category?: string | null;
  short_description?: string;
  description?: string;
  image_url?: string;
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
