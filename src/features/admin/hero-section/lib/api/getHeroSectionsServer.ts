"use server";
import { cookies } from "next/headers";
import {
  HeroSection,
  HeroSectionsResponse,
} from "../../types/hero-section.types";
import { convertToPlainObject } from "@/utils/convertToPlainObject";
import { unstable_cache } from "next/cache";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://kafelamart.com";

export const getHeroSectionsServer = unstable_cache(
  async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: "active" | "inactive";
    sort?: string;
    order?: "asc" | "desc";
  }): Promise<HeroSectionsResponse> => {
    try {
      const searchParams = new URLSearchParams();

      if (params?.page) searchParams.append("page", params.page.toString());
      if (params?.limit) searchParams.append("limit", params.limit.toString());
      if (params?.search) searchParams.append("search", params.search);
      if (params?.status) searchParams.append("status", params.status);
      if (params?.sort) searchParams.append("sort", params.sort);
      if (params?.order) searchParams.append("order", params.order);

      const cookieStore = await cookies();
      const cookieHeader = cookieStore.toString();

      const url = `${API_BASE_URL}/api/admin/hero-section?${searchParams.toString()}`;

      const response = await fetch(url, {
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        next: { revalidate: 300 }, // 5 minutes cache
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      // Convert to plain objects for client components
      return {
        ...data,
        data: data.data.map((heroSection: any) =>
          convertToPlainObject(heroSection),
        ),
      };
    } catch (error) {
      console.error("Error fetching hero sections:", error);
      throw error;
    }
  },
  ["hero-sections"],
  {
    revalidate: 300,
    tags: ["hero-sections"],
  },
);

export const getHeroSectionByIdServer = unstable_cache(
  async (id: string): Promise<HeroSection> => {
    try {
      const cookieStore = await cookies();
      const cookieHeader = cookieStore.toString();

      const url = `${API_BASE_URL}/api/admin/hero-section/${id}`;

      const response = await fetch(url, {
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        next: { revalidate: 300 },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const { data } = await response.json();

      // Convert to plain object for client components
      return convertToPlainObject(data);
    } catch (error) {
      console.error(`Error fetching hero section ${id}:`, error);
      throw error;
    }
  },
  ["hero-section-by-id"],
  {
    revalidate: 300,
    tags: ["hero-sections"],
  },
);
