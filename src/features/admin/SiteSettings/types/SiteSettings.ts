export interface SiteSettings {
  _id?: string;
  headerCode?: string;
  footerCode?: string;
  customCSS?: string;
  customJS?: string;
  googleAnalytics?: {
    enabled: boolean;
    trackingId?: string;
  };
  googleTagManager?: {
    enabled: boolean;
    containerId?: string;
  };
  facebookPixel?: {
    enabled: boolean;
    pixelId?: string;
  };
  tiktokPixel?: {
    enabled: boolean;
    pixelId?: string;
  };
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    keywords?: string;
    ogImage?: string;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SiteSettingsFormData {
  headerCode: string;
  footerCode: string;
  customCSS: string;
  customJS: string;
  googleAnalytics: {
    enabled: boolean;
    trackingId: string;
  };
  googleTagManager: {
    enabled: boolean;
    containerId: string;
  };
  facebookPixel: {
    enabled: boolean;
    pixelId: string;
  };
  tiktokPixel: {
    enabled: boolean;
    pixelId: string;
  };
  seo: {
    metaTitle: string;
    metaDescription: string;
    keywords: string;
    ogImage: string;
  };
}
