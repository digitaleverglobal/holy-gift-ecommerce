import { useState, useEffect } from "react";
import { SiteSettings, SiteSettingsFormData } from "../types/SiteSettings";

export const useSiteConfig = () => {
  const [config, setConfig] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchConfig = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/site-setting");
      const result = await response.json();

      if (result.success) {
        setConfig(result.data);
        setError(null);
      } else {
        setError(result.error || "Failed to fetch configuration");
      }
    } catch (err) {
      setError("Network error occurred");
      console.error("Error fetching site config:", err);
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async (data: Partial<SiteSettingsFormData>) => {
    try {
      setSaving(true);
      setError(null);

      const response = await fetch("/api/admin/site-setting", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (result.success) {
        setConfig(result.data);
        return { success: true, message: result.message };
      } else {
        const errorMsg = result.error || "Failed to save configuration";
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      const errorMsg = "Network error occurred";
      setError(errorMsg);
      console.error("Error saving site config:", err);
      return { success: false, error: errorMsg };
    } finally {
      setSaving(false);
    }
  };

  const resetConfig = async () => {
    try {
      setSaving(true);
      setError(null);

      const response = await fetch("/api/admin/site-setting", {
        method: "DELETE",
      });

      const result = await response.json();

      if (result.success) {
        await fetchConfig(); // Refresh the config
        return { success: true, message: result.message };
      } else {
        const errorMsg = result.error || "Failed to reset configuration";
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      const errorMsg = "Network error occurred";
      setError(errorMsg);
      console.error("Error resetting site config:", err);
      return { success: false, error: errorMsg };
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  return {
    config,
    loading,
    saving,
    error,
    saveConfig,
    resetConfig,
    refetch: fetchConfig,
  };
};
