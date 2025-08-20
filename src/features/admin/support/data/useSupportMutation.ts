"use client";

import { useSession } from "next-auth/react";
import { useState } from "react";

export function useSupportMutations() {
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

  const createSupport = async (supportData: SupportData): Promise<any> => {
    if (!session) throw new Error("Not authenticated");

    setLoading(true);
    try {
      const response = await fetch("/api/supports", {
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

  const updateSupport = async (
    id: string,
    updateData: UpdateSupportData
  ): Promise<UpdateSupportResponse> => {
    if (!session) throw new Error("Not authenticated");

    setLoading(true);
    try {
      const response = await fetch(`/api/supports/${id}`, {
        method: "PATCH",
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

  return { createSupport, updateSupport, loading };
}
