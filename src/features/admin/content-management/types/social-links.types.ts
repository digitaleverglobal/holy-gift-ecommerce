import { Document } from "mongoose";

export type SocialPlatform =
  | "facebook"
  | "twitter"
  | "instagram"
  | "youtube"
  | "linkedin"
  | "tiktok"
  | "pinterest"
  | "whatsapp"
  | "telegram"
  | "discord";

export interface ISocialLink {
  id: string;
  platform: SocialPlatform;
  url: string;
  isActive: boolean;
  priority: number;
  createdBy?: string;
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Interface for Mongoose documents (server-side only)
export interface ISocialLinkDocument extends Document {
  platform: SocialPlatform;
  url: string;
  isActive: boolean;
  priority: number;
  createdBy: any; // ObjectId
  updatedBy?: any; // ObjectId
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateSocialLinkInput {
  platform: SocialPlatform;
  url: string;
  isActive?: boolean;
  priority?: number;
}

export interface UpdateSocialLinkInput {
  platform?: SocialPlatform;
  url?: string;
  isActive?: boolean;
  priority?: number;
}

export interface SocialLinksResponse {
  success: boolean;
  data: {
    social_links: ISocialLink[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  message: string;
}

export interface SocialLinkResponse {
  success: boolean;
  data: {
    social_link: ISocialLink;
  };
  message: string;
}
