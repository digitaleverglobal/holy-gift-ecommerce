import { useState, useEffect } from "react";

export interface Category {
  _id: string;
  id: string;
  title: string;
  slug: string;
  description: string;
  image_url: string | null;
  parent_category: string | null;
  productCount: number;
}

interface CategoriesResponse {
  success: boolean;
  data: {
    categories: Category[];
    total: number;
    meta: {
      fetched_at: string;
      include_product_count: boolean;
    };
  };
}

interface UseCategoriesOptions {
  includeProductCount?: boolean;
}

interface UseCategoriesReturn {
  categories: Category[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useCategories(
  options: UseCategoriesOptions = {}
): UseCategoriesReturn {
  const { includeProductCount = true } = options;

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (includeProductCount) {
        params.set("includeProductCount", "true");
      }

      const response = await fetch(`/api/categories?${params.toString()}`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result: CategoriesResponse = await response.json();

      if (result.success) {
        setCategories(result.data.categories || []);
      } else {
        throw new Error("Failed to fetch categories");
      }
    } catch (err) {
      console.error("Error fetching categories:", err);
      setError(err instanceof Error ? err.message : "Unknown error occurred");
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [includeProductCount]);

  const refetch = () => {
    fetchCategories();
  };

  return {
    categories,
    loading,
    error,
    refetch,
  };
}

// Helper function to get category by ID or slug
export function findCategory(
  categories: Category[],
  identifier: string
): Category | undefined {
  return categories.find(
    (category) =>
      category._id === identifier ||
      category.id === identifier ||
      category.slug === identifier
  );
}

// Helper function to get categories with product count > 0
export function getCategoriesWithProducts(categories: Category[]): Category[] {
  return categories.filter((category) => category.productCount > 0);
}
