import { siteUrl } from "@/config/site";

/** Brand and contact details of this site, from its Site Configuration. */
export interface SiteSettings {
  siteName: string;
  supportEmail: string;
  supportPhone: string;
}

/** The SiteConfig fields read here (admin: Content Management -> Navbar -> Site Configuration). */
export interface SiteConfigFields {
  site_name?: string | null;
  support_email?: string | null;
  customer_support_number?: string | null;
}

// Holy Gift's values: what this code showed before these became settings
const DEFAULT_SITE_NAME = "Holy Gift";
const DEFAULT_SUPPORT_PHONE = "+880 17 195 50005";

/**
 * Fills empty settings with defaults. The support email defaults to
 * support@<this site's domain> (support@holygift.com.bd on Holy Gift), so a
 * site that has not set one never shows another site's address.
 */
export function resolveSiteSettings(
  config: SiteConfigFields | null | undefined,
  baseUrl: string = siteUrl(),
): SiteSettings {
  const domain = new URL(baseUrl).host.replace(/^www\./, "");
  return {
    siteName: config?.site_name?.trim() || DEFAULT_SITE_NAME,
    supportEmail: config?.support_email?.trim() || `support@${domain}`,
    supportPhone:
      config?.customer_support_number?.trim() || DEFAULT_SUPPORT_PHONE,
  };
}
