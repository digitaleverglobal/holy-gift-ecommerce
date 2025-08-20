"use client";

import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";

export function useSupports() {
  const { data: session, status } = useSession();
  const [supports, setSupports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSupports = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/supports");
      if (!response.ok) {
        throw new Error(`Error! status: ${response.status}`);
      }

      const data = await response.json();
      setSupports(data);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(String(err));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === "loading") return; // Still loading session
    if (!session) {
      setError("Not authenticated");
      setLoading(false);
      return;
    }

    fetchSupports();
  }, [session, status]);

  return { supports, loading, error, refetch: fetchSupports };
}
