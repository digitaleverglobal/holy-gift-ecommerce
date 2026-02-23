import {
  NavbarResponse,
  SiteConfigResponse,
  INavbarItem,
  ISiteConfig,
} from "../../types/navbar.types";
import { connectToDatabase } from "@/database/db";
import { NavbarItemModel, SiteConfigModel } from "@/database/models";

export async function getCachedNavbarItems(): Promise<NavbarResponse> {
  try {
    await connectToDatabase();
    const rawItems = await NavbarItemModel.find({ is_active: true })
      .sort({ priority: 1 })
      .limit(100)
      .lean();

    // Transform _id → id to match the INavbarItem interface
    const navbarItems: INavbarItem[] = (rawItems || []).map((item: any) => ({
      id: item._id?.toString() || item.id,
      title: item.title,
      slug: item.slug,
      is_active: item.is_active,
      priority: item.priority,
      createdBy: item.createdBy?.toString(),
      updatedBy: item.updatedBy?.toString(),
      createdAt: item.createdAt?.toISOString?.() || item.createdAt,
      updatedAt: item.updatedAt?.toISOString?.() || item.updatedAt,
    }));

    return {
      success: true,
      message: "Navbar items fetched successfully",
      data: {
        navbar_items: navbarItems || [],
      },
    };
  } catch (error) {
    console.error("Error fetching navbar items:", error);
    return {
      success: false,
      message: "Failed to fetch navbar items",
      data: {
        navbar_items: [],
      },
    };
  }
}

export async function getCachedSiteConfig(): Promise<SiteConfigResponse> {
  try {
    await connectToDatabase();
    const siteConfig = (await SiteConfigModel.findOne()
      .sort({ updatedAt: -1 })
      .lean()) as unknown as ISiteConfig | null;

    return {
      status: true,
      message: siteConfig
        ? "Site configuration fetched successfully"
        : "No site configuration found",
      data: {
        site_config: siteConfig || ({} as ISiteConfig),
      },
    };
  } catch (error) {
    console.error("Error fetching site config:", error);
    return {
      status: false,
      message: "Failed to fetch site config",
      data: {
        site_config: {},
      },
    };
  }
}
