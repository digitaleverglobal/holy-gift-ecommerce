export interface IStaticPage {
  _id?: string;
  page_title: string;
  slug: string;
  content: string;
  cover_image?: string;
  video_url?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface ICreateStaticPage {
  page_title: string;
  slug?: string; // Optional as it can be auto-generated
  content: string;
  cover_image?: string;
  video_url?: string;
  is_active?: boolean;
}

export interface IUpdateStaticPage {
  page_title?: string;
  slug?: string;
  content?: string;
  cover_image?: string;
  video_url?: string;
  is_active?: boolean;
}

export interface StaticPagesResponse {
  success: boolean;
  data: {
    static_pages: IStaticPage[];
    pagination: {
      currentPage: number;
      totalPages: number;
      totalItems: number;
      itemsPerPage: number;
      hasNextPage: boolean;
      hasPreviousPage: boolean;
    };
  };
  message?: string;
}

export interface StaticPageResponse {
  success: boolean;
  data: IStaticPage;
  message?: string;
}

export interface DeleteStaticPageResponse {
  success: boolean;
  message: string;
}

// Common static page templates
export const STATIC_PAGE_TEMPLATES = {
  ABOUT_US: {
    page_title: "About Us",
    slug: "about-us",
    content: "<h1>About Us</h1><p>Tell your story here...</p>",
  },
  CONTACT: {
    page_title: "Contact",
    slug: "contact",
    content: "<h1>Contact Us</h1><p>Get in touch with us...</p>",
  },
  PRIVACY_POLICY: {
    page_title: "Privacy Policy",
    slug: "privacy-policy",
    content: "<h1>Privacy Policy</h1><p>Your privacy policy content...</p>",
  },
  TERMS_CONDITIONS: {
    page_title: "Terms & Conditions",
    slug: "terms-conditions",
    content: "<h1>Terms & Conditions</h1><p>Your terms and conditions...</p>",
  },
} as const;
