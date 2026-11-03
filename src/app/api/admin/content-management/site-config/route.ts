import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
// Import models to ensure registration
import "@/database/models";
import { SiteConfigModel as SiteConfig } from "@/database/models";
import { getServerAuthSession } from "@/lib/authOptions";
import { sendResponse } from "@/utils/sendResponse";
import { siteConfigSchema } from "@/features/admin/content-management/validation/navbar.validation";
import { uploadToSpaces, deleteFromSpaces } from "@/lib/uploadToCloud";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { invalidateSiteSettingsCache } from "@/lib/site-settings/server";

export async function GET() {
  try {
    await connectToDatabase();

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json(
        sendResponse(true, "Site configuration fetched successfully", {
          site_config: null,
        })
      );
    }

    const siteConfig = await SiteConfig.findOne().sort({ updatedAt: -1 });

    return NextResponse.json(
      sendResponse(
        true,
        siteConfig
          ? "Site configuration fetched successfully"
          : "No site configuration found",
        {
          site_config: siteConfig || null,
        }
      )
    );
  } catch (error: any) {
    console.error("Error fetching site configuration:", error);
    return NextResponse.json(
      sendResponse(
        false,
        error.message || "Failed to fetch site configuration",
        null
      ),
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();

    if (!session?.user?.id) {
      return NextResponse.json(sendResponse(false, "Unauthorized", null), {
        status: 401,
      });
    }
    // Same permission that shows the Site Configuration page in the menu
    if (!(await hasPermission(PERMISSIONS.CONTENT_MANAGEMENT.MANAGE))) {
      return NextResponse.json(sendResponse(false, "Access denied", null), {
        status: 403,
      });
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json(
        sendResponse(true, "Site configuration fetched successfully", {
          site_config: null,
        })
      );
    }

    await connectToDatabase();

    // Parse FormData
    const formData = await request.formData();

    // Extract files
    const logoFile = formData.get("logo_file") as File | null;
    const faviconFile = formData.get("favicon_file") as File | null;

    // Get existing image paths to keep
    const existingLogo = (formData.get("existingLogo") as string) || "";
    const existingFavicon = (formData.get("existingFavicon") as string) || "";

    // Build data object from form fields
    const siteConfigData: any = {};
    formData.forEach((value, key) => {
      if (
        key !== "logo_file" &&
        key !== "favicon_file" &&
        key !== "existingLogo" &&
        key !== "existingFavicon"
      ) {
        siteConfigData[key] = value;
      }
    });

    // Validate the data
    const validationResult = siteConfigSchema.safeParse(siteConfigData);
    if (!validationResult.success) {
      const errorMessages = validationResult.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }));

      return NextResponse.json(
        sendResponse(false, "Invalid data", null, undefined, errorMessages),
        { status: 400 }
      );
    }

    // Upload new logo if provided
    let logoPath = existingLogo;
    if (logoFile) {
      const logoUploadResult = await uploadToSpaces({
        file: logoFile,
        folderName: "site-config",
      });

      if (!logoUploadResult.success) {
        throw new Error("Failed to upload logo");
      }

      logoPath = logoUploadResult.relativePath || "";
    }

    // Upload new favicon if provided
    let faviconPath = existingFavicon;
    if (faviconFile) {
      const faviconUploadResult = await uploadToSpaces({
        file: faviconFile,
        folderName: "site-config",
      });

      if (!faviconUploadResult.success) {
        throw new Error("Failed to upload favicon");
      }

      faviconPath = faviconUploadResult.relativePath || "";
    }

    const {
      site_name,
      customer_support_number,
      whatsapp_number,
      footer_sub_header,
      office_address,
      support_email,
      navbar_bg_color,
      navbar_text_primary_color,
      navbar_text_secondary_color,
      top_navbar_bg_color,
      top_navbar_text_color,
      footer_bg_color,
      footer_text_primary_color,
      footer_text_secondary_color,
    } = validationResult.data;

    // Check if site config already exists
    let siteConfig = await SiteConfig.findOne();

    if (siteConfig) {
      // Delete old images if they're being replaced
      if (logoFile && siteConfig.logo && siteConfig.logo !== logoPath) {
        await deleteFromSpaces(siteConfig.logo);
      }
      if (
        faviconFile &&
        siteConfig.favicon &&
        siteConfig.favicon !== faviconPath
      ) {
        await deleteFromSpaces(siteConfig.favicon);
      }

      // Update existing configuration
      siteConfig.site_name = site_name;
      siteConfig.logo = logoPath;
      siteConfig.favicon = faviconPath;
      siteConfig.customer_support_number = customer_support_number;
      siteConfig.whatsapp_number = whatsapp_number;
      siteConfig.footer_sub_header = footer_sub_header;
      siteConfig.office_address = office_address;
      siteConfig.support_email = support_email;
      siteConfig.navbar_bg_color = navbar_bg_color;
      siteConfig.navbar_text_primary_color = navbar_text_primary_color;
      siteConfig.navbar_text_secondary_color = navbar_text_secondary_color;
      siteConfig.top_navbar_bg_color = top_navbar_bg_color;
      siteConfig.top_navbar_text_color = top_navbar_text_color;
      siteConfig.footer_bg_color = footer_bg_color;
      siteConfig.footer_text_primary_color = footer_text_primary_color;
      siteConfig.footer_text_secondary_color = footer_text_secondary_color;
      siteConfig.updatedBy = session.user.id;

      await siteConfig.save();
      invalidateSiteSettingsCache();
    } else {
      // Create new configuration
      siteConfig = new SiteConfig({
        site_name,
        logo: logoPath,
        favicon: faviconPath,
        customer_support_number,
        whatsapp_number,
        footer_sub_header,
        office_address,
        support_email,
        navbar_bg_color,
        navbar_text_primary_color,
        navbar_text_secondary_color,
        top_navbar_bg_color,
        top_navbar_text_color,
        footer_bg_color,
        footer_text_primary_color,
        footer_text_secondary_color,
        updatedBy: session.user.id,
      });

      await siteConfig.save();
      invalidateSiteSettingsCache();
    }

    return NextResponse.json(
      sendResponse(true, "Site configuration saved successfully", {
        site_config: siteConfig,
      })
    );
  } catch (error: any) {
    console.error("Error saving site configuration:", error);
    return NextResponse.json(
      sendResponse(
        false,
        error.message || "Failed to save site configuration",
        null
      ),
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerAuthSession();

    if (!session?.user?.id) {
      return NextResponse.json(sendResponse(false, "Unauthorized", null), {
        status: 401,
      });
    }
    // Same permission that shows the Site Configuration page in the menu
    if (!(await hasPermission(PERMISSIONS.CONTENT_MANAGEMENT.MANAGE))) {
      return NextResponse.json(sendResponse(false, "Access denied", null), {
        status: 403,
      });
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json(
        sendResponse(true, "Site configuration fetched successfully", {
          site_config: null,
        })
      );
    }

    await connectToDatabase();

    // Parse FormData
    const formData = await request.formData();

    // Extract files
    const logoFile = formData.get("logo_file") as File | null;
    const faviconFile = formData.get("favicon_file") as File | null;

    // Get existing image paths to keep
    const existingLogo = (formData.get("existingLogo") as string) || "";
    const existingFavicon = (formData.get("existingFavicon") as string) || "";

    // Build data object from form fields
    const siteConfigData: any = {};
    formData.forEach((value, key) => {
      if (
        key !== "logo_file" &&
        key !== "favicon_file" &&
        key !== "existingLogo" &&
        key !== "existingFavicon"
      ) {
        siteConfigData[key] = value;
      }
    });

    // Validate the data
    const validationResult = siteConfigSchema.safeParse(siteConfigData);
    if (!validationResult.success) {
      const errorMessages = validationResult.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }));

      return NextResponse.json(
        sendResponse(false, "Invalid data", null, undefined, errorMessages),
        { status: 400 }
      );
    }

    // Get existing site config
    const existingSiteConfig = await SiteConfig.findOne();

    // Upload new logo if provided
    let logoPath = existingLogo;
    if (logoFile) {
      const logoUploadResult = await uploadToSpaces({
        file: logoFile,
        folderName: "site-config",
      });

      if (!logoUploadResult.success) {
        throw new Error("Failed to upload logo");
      }

      logoPath = logoUploadResult.relativePath || "";

      // Delete old logo if it exists and is different
      if (
        existingSiteConfig?.logo &&
        existingSiteConfig.logo !== existingLogo
      ) {
        await deleteFromSpaces(existingSiteConfig.logo);
      }
    } else if (!existingLogo && existingSiteConfig?.logo) {
      // User removed the logo without replacing it
      await deleteFromSpaces(existingSiteConfig.logo);
      logoPath = "";
    }

    // Upload new favicon if provided
    let faviconPath = existingFavicon;
    if (faviconFile) {
      const faviconUploadResult = await uploadToSpaces({
        file: faviconFile,
        folderName: "site-config",
      });

      if (!faviconUploadResult.success) {
        throw new Error("Failed to upload favicon");
      }

      faviconPath = faviconUploadResult.relativePath || "";

      // Delete old favicon if it exists and is different
      if (
        existingSiteConfig?.favicon &&
        existingSiteConfig.favicon !== existingFavicon
      ) {
        await deleteFromSpaces(existingSiteConfig.favicon);
      }
    } else if (!existingFavicon && existingSiteConfig?.favicon) {
      // User removed the favicon without replacing it
      await deleteFromSpaces(existingSiteConfig.favicon);
      faviconPath = "";
    }

    const {
      site_name,
      customer_support_number,
      whatsapp_number,
      footer_sub_header,
      office_address,
      support_email,
      navbar_bg_color,
      navbar_text_primary_color,
      navbar_text_secondary_color,
      top_navbar_bg_color,
      top_navbar_text_color,
      footer_bg_color,
      footer_text_primary_color,
      footer_text_secondary_color,
    } = validationResult.data;

    // Find and update the site configuration
    const siteConfig = await SiteConfig.findOneAndUpdate(
      {},
      {
        site_name,
        logo: logoPath,
        favicon: faviconPath,
        customer_support_number,
        whatsapp_number,
        footer_sub_header,
        office_address,
        support_email,
        navbar_bg_color,
        navbar_text_primary_color,
        navbar_text_secondary_color,
        top_navbar_bg_color,
        top_navbar_text_color,
        footer_bg_color,
        footer_text_primary_color,
        footer_text_secondary_color,
        updatedBy: session.user.id,
      },
      {
        new: true,
        upsert: true, // Create if doesn't exist
      }
    );
    invalidateSiteSettingsCache();

    return NextResponse.json(
      sendResponse(true, "Site configuration updated successfully", {
        site_config: siteConfig,
      })
    );
  } catch (error: any) {
    console.error("Error updating site configuration:", error);
    return NextResponse.json(
      sendResponse(
        false,
        error.message || "Failed to update site configuration",
        null
      ),
      { status: 500 }
    );
  }
}
