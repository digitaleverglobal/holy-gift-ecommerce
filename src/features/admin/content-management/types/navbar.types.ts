import { Document } from "mongoose";
import {
  CreateNavbarItemSchema,
  UpdateNavbarItemSchema,
} from "../validation/navbar.validation";

export interface INavbarItem {
  id: string;
  title: string;
  slug: string;
  is_active: boolean;
  priority: number;
  createdBy?: string;
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Interface for Mongoose documents (server-side only)
export interface INavbarItemDocument extends Document {
  title: string;
  slug: string;
  is_active: boolean;
  priority: number;
  createdBy: any; // ObjectId
  updatedBy?: any; // ObjectId
  createdAt: Date;
  updatedAt: Date;
}

// Use validation schema types for consistency
export type CreateNavbarItemInput = CreateNavbarItemSchema;
export type UpdateNavbarItemInput = UpdateNavbarItemSchema;

export interface NavbarResponse {
  success: boolean;
  message: string;
  data: {
    navbar_items: INavbarItem[];
    pagination?: {
      current_page: number;
      total_pages: number;
      total_items: number;
      items_per_page: number;
    };
  };
}

export interface SingleNavbarItemResponse {
  success: boolean;
  message: string;
  data: {
    navbar_item: INavbarItem;
  };
}

export interface ISiteConfig {
  id?: string;
  site_name?: string;
  logo?: string;
  favicon?: string;
  customer_support_number?: string;
  whatsapp_number?: string;
  footer_sub_header?: string;
  office_address?: string;
  support_email?: string;
  // Color Configuration Fields
  navbar_bg_color?: string;
  navbar_text_primary_color?: string;
  navbar_text_secondary_color?: string;
  top_navbar_bg_color?: string;
  top_navbar_text_color?: string;
  footer_bg_color?: string;
  footer_text_primary_color?: string;
  footer_text_secondary_color?: string;
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ISiteConfigDocument extends Document {
  site_name?: string;
  logo?: string;
  favicon?: string;
  customer_support_number?: string;
  whatsapp_number?: string;
  footer_sub_header?: string;
  office_address?: string;
  support_email?: string;
  // Color Configuration Fields
  navbar_bg_color?: string;
  navbar_text_primary_color?: string;
  navbar_text_secondary_color?: string;
  top_navbar_bg_color?: string;
  top_navbar_text_color?: string;
  footer_bg_color?: string;
  footer_text_primary_color?: string;
  footer_text_secondary_color?: string;
  updatedBy?: any; // ObjectId
  createdAt: Date;
  updatedAt: Date;
}

export interface SiteConfigResponse {
  status: boolean;
  message: string;
  data: {
    site_config: ISiteConfig;
  };
}
