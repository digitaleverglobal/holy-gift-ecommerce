"use client";

import { useEffect, useState } from "react";
import { SiteSettings } from "../types/SiteSettings";

export default function SiteFooterScripts() {
  const [config, setConfig] = useState<SiteSettings | null>(null);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const response = await fetch("/api/admin/site-setting");
        const result = await response.json();

        if (result.success) {
          setConfig(result.data);
        }
      } catch (error) {
        console.error("Error fetching site config:", error);
      }
    };

    fetchConfig();
  }, []);

  useEffect(() => {
    if (config?.customJS) {
      const script = document.createElement("script");
      script.innerHTML = config.customJS;
      document.body.appendChild(script);

      return () => {
        document.body.removeChild(script);
      };
    }
  }, [config?.customJS]);

  if (!config) return null;

  return (
    <>
      {/* Google Tag Manager NoScript */}
      {config.googleTagManager?.enabled &&
        config.googleTagManager.containerId && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${config.googleTagManager.containerId}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
        )}

      {/* Facebook Pixel NoScript */}
      {config.facebookPixel?.enabled && config.facebookPixel.pixelId && (
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src={`https://www.facebook.com/tr?id=${config.facebookPixel.pixelId}&ev=PageView&noscript=1`}
          />
        </noscript>
      )}

      {/* Footer Code */}
      {config.footerCode && (
        <div dangerouslySetInnerHTML={{ __html: config.footerCode }} />
      )}
    </>
  );
}
