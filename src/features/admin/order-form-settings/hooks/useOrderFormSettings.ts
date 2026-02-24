"use client";

import { useEffect, useState } from "react";
import { IOrderFormSettings } from "../types/orderFormSettingsTypes";

export function useOrderFormSettings() {
  const [settings, setSettings] = useState<IOrderFormSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const response = await fetch("/api/admin/order-form-settings", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Failed to fetch settings");
        }

        const data = await response.json();

        if (data.success && data.data) {
          setSettings(data.data);
        } else {
          // Set default settings if API fails
          setSettings({
            show_district: true,
            district_required: true,
            show_thana: true,
            thana_required: true,
            show_email: false,
            email_required: false,
          });
        }
      } catch (err) {
        console.error("Error fetching order form settings:", err);
        setError(err instanceof Error ? err.message : "Unknown error");
        // Set default settings on error
        setSettings({
          show_district: true,
          district_required: true,
          show_thana: true,
          thana_required: true,
          show_email: false,
          email_required: false,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  return { settings, loading, error };
}
