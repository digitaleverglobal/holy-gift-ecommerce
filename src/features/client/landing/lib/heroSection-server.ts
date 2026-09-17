import { unstable_noStore as noStore } from "next/cache";
import { connectToDatabase } from "@/database/db";
import { HeroSectionModel } from "@/features/admin/hero-section/schema/hero-section.schema";

export interface HeroSectionData {
  _id: string;
  banner_image: string;
  feature_product_1?: string;
  feature_product_2?: string;
  feature_product_3?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

const toIsoString = (value: unknown): string =>
  value instanceof Date ? value.toISOString() : String(value ?? "");

const toIdString = (value: unknown): string | undefined =>
  value ? String(value) : undefined;

/**
 * Reads the active hero section straight from the database.
 *
 * The storefront deliberately does NOT go through /api/admin/hero-section:
 * that route requires an admin session, and a server component fetch carries
 * no cookies, so the request always came back 403 and the banner silently
 * disappeared for every visitor. Reading the model here also drops an HTTP
 * round-trip the server was making to itself.
 */
export async function getActiveHeroSection(): Promise<HeroSectionData | null> {
  noStore(); // disable caching for freshest content
  try {
    await connectToDatabase();

    const heroSection = await HeroSectionModel.findOne({ status: "active" })
      .sort({ created_at: -1 })
      .lean<Record<string, unknown> | null>();

    if (!heroSection) return null;

    return {
      _id: String(heroSection._id),
      banner_image: String(heroSection.banner_image ?? ""),
      feature_product_1: toIdString(heroSection.feature_product_1),
      feature_product_2: toIdString(heroSection.feature_product_2),
      feature_product_3: toIdString(heroSection.feature_product_3),
      status: String(heroSection.status ?? "active"),
      created_at: toIsoString(heroSection.created_at),
      updated_at: toIsoString(heroSection.updated_at),
    };
  } catch (e) {
    console.error("Failed to load active hero section:", e);
    return null;
  }
}
