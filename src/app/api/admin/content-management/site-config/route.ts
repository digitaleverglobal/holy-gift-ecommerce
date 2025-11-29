import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
// Import models to ensure registration
import "@/database/models";
import { SiteConfigModel as SiteConfig } from "@/database/models";
import { getServerAuthSession } from "@/lib/authOptions";
import { sendResponse } from "@/utils/sendResponse";
import { siteConfigSchema } from "@/features/admin/content-management/validation/navbar.validation";

export async function GET() {
  try {
    await connectToDatabase();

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

    await connectToDatabase();

    const body = await request.json();

    // Validate the request body
    const validationResult = siteConfigSchema.safeParse(body);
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

    const {
      site_name,
      logo,
      favicon,
      customer_support_number,
      whatsapp_number,
      footer_sub_header,
      office_address,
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
      // Update existing configuration
      siteConfig.site_name = site_name;
      siteConfig.logo = logo;
      siteConfig.favicon = favicon;
      siteConfig.customer_support_number = customer_support_number;
      siteConfig.whatsapp_number = whatsapp_number;
      siteConfig.footer_sub_header = footer_sub_header;
      siteConfig.office_address = office_address;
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
    } else {
      // Create new configuration
      siteConfig = new SiteConfig({
        site_name,
        logo,
        favicon,
        customer_support_number,
        whatsapp_number,
        footer_sub_header,
        office_address,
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

    await connectToDatabase();

    const body = await request.json();

    // Validate the request body
    const validationResult = siteConfigSchema.safeParse(body);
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

    const {
      site_name,
      logo,
      favicon,
      customer_support_number,
      whatsapp_number,
      footer_sub_header,
      office_address,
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
        logo,
        favicon,
        customer_support_number,
        whatsapp_number,
        footer_sub_header,
        office_address,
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
