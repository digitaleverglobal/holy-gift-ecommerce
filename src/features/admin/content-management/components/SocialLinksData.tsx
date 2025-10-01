import { cache } from "react";
import "server-only";
// Import models to ensure registration
import "@/database/models";
import { SocialLinksResponse } from "../types/social-links.types";
import { getSocialLinks } from "../lib/api/social-links-server";

export const preloadSocialLinksData = () => {
  void getCachedSocialLinks();
};

export const getCachedSocialLinks = cache(
  async (): Promise<SocialLinksResponse> => {
    return await getSocialLinks();
  }
);
