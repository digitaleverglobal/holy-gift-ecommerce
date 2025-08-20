"use client";

import { useSession } from "next-auth/react";
import { useState } from "react";

export function useCategoriesMutations() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);

  interface SupportData {
    // Define the properties of supportData here
    // Example:
    // subject: string;
    // message: string;
    [key: string]: any;
  }

  interface UpdateSupportData {
    // Define the properties of updateData here
    // Example:
    // status?: string;
    [key: string]: any;
  }

  const createCategory = async (supportData: SupportData): Promise<any> => {
    if (!session) throw new Error("Not authenticated");

    setLoading(true);
    try {
      const response = await fetch(`/api/admin/category`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(supportData),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } finally {
      setLoading(false);
    }
  };

  interface UpdateSupportResponse {
    // Define the properties of the response here if known
    [key: string]: any;
  }

  const updateCategories = async (
    id: string,
    updateData: UpdateSupportData
  ): Promise<UpdateSupportResponse> => {
    if (!session) throw new Error("Not authenticated");

    setLoading(true);
    try {
      const response = await fetch(`/api/admin/category/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } finally {
      setLoading(false);
    }
  };

  return { createCategory, updateCategories, loading };
}
