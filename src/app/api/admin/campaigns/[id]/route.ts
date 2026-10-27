import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateCampaignSchema } from "@/features/admin/campaigns/validation/campaign.validation";
import { CampaignModel } from "@/features/admin/campaigns/schema/campaign.schema";
import {
  updateCampaignedProductStatus,
  removeCampaignedProductStatus,
} from "@/features/admin/campaigns/lib/utils/campaignProductUtils";
import { uploadToSpaces, deleteFromSpaces } from "@/lib/uploadToCloud";
import mongoose from "mongoose";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid campaign ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find campaign by ID and populate product variants
    const campaign = await CampaignModel.findById(id)
      .populate({
        path: "product_variants",
        select: "SKU regular_price special_price product_id stock",
        populate: {
          path: "product_id",
          select: "title images category_id",
        },
      })
      .populate("gift_product.product_id", "title images slug")
      .populate("gift_product.variant_ids", "SKU regular_price special_price")
      .lean();

    if (!campaign) {
      throw new NotFoundError("Campaign not found");
    }

    return createSuccessResponse(campaign);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid campaign ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Get the existing campaign
    const existingCampaign = await CampaignModel.findById(id);
    if (!existingCampaign) {
      throw new NotFoundError("Campaign not found");
    }

    // Check if request is FormData
    const contentType = request.headers.get("content-type");
    let updateData: any;

    if (contentType?.includes("multipart/form-data")) {
      const formData = await request.formData();

      // Extract cover image files
      const coverImageFiles = formData.getAll("cover_image_files") as File[];
      const existingCoverImages = formData.getAll(
        "existing_cover_images"
      ) as string[];
      const coverImageUrls: string[] = [...existingCoverImages];

      // Delete removed cover images
      const originalCoverImages = existingCampaign.cover_images || [];
      const removedCoverImages = originalCoverImages.filter(
        (url: string) => !existingCoverImages.includes(url)
      );
      for (const imageUrl of removedCoverImages) {
        try {
          await deleteFromSpaces(imageUrl);
        } catch (error) {
          console.warn("Failed to delete cover image:", imageUrl);
        }
      }

      // Upload new cover images
      if (coverImageFiles.length > 0) {
        for (const file of coverImageFiles) {
          if (file.size > 0) {
            const uploadResult = await uploadToSpaces({
              file,
              folderName: "campaigns/covers",
            });
            if (uploadResult.success && uploadResult.relativePath) {
              coverImageUrls.push(uploadResult.relativePath);
            }
          }
        }
      }

      // Process gallery sections
      const gallerySections: any[] = [];
      const sectionMap = new Map<number, any>();

      // Collect section data with debug logging
      console.log("=== Processing Gallery Sections ===");
      for (const [key, value] of formData.entries()) {
        if (key.startsWith("gallery_sections")) {
          console.log(
            `Key: ${key}, Value type: ${typeof value}, Is File: ${
              value instanceof File
            }, Constructor: ${value.constructor.name}, Value: ${
              value instanceof File ? value.name : value
            }`
          );
        }

        const match = key.match(/gallery_sections\[(\d+)\]\[(\w+)\]/);
        if (match) {
          const sectionIndex = parseInt(match[1]);
          const fieldName = match[2];

          if (!sectionMap.has(sectionIndex)) {
            sectionMap.set(sectionIndex, {
              titles: [],
              imageFiles: [],
              existingImages: [],
              button_enabled: false,
              button_text: "",
              button_position: "bottom",
            });
          }

          const section = sectionMap.get(sectionIndex);

          if (fieldName === "titles") {
            section.titles.push(value);
          } else if (fieldName === "image_files" && value instanceof File) {
            console.log(
              `Adding image file for section ${sectionIndex}: ${value.name}, size: ${value.size}, type: ${value.type}`
            );
            section.imageFiles.push(value);
          } else if (fieldName === "existing_images") {
            section.existingImages.push(value);
          } else if (fieldName === "button_enabled") {
            section.button_enabled = value === "true";
          } else if (fieldName === "button_text") {
            section.button_text = value as string;
          } else if (fieldName === "button_position") {
            section.button_position = value as string;
          }
        }
      }
      console.log("Section map:", Array.from(sectionMap.entries()));

      // Process each gallery section
      console.log("Processing sections from map...");
      for (const [sectionIndex, section] of sectionMap.entries()) {
        console.log(`Section ${sectionIndex}:`, {
          titles: section.titles,
          existingImages: section.existingImages,
          newImageFiles: section.imageFiles.map((f: File) => f.name),
        });

        const sectionImageUrls: string[] = [...section.existingImages];

        // Delete removed gallery images for this section
        const originalSection =
          existingCampaign.gallery_sections?.[sectionIndex];
        if (originalSection?.images) {
          const removedImages = originalSection.images.filter(
            (url: string) => !section.existingImages.includes(url)
          );
          console.log(
            `Removed images for section ${sectionIndex}:`,
            removedImages
          );
          for (const imageUrl of removedImages) {
            try {
              await deleteFromSpaces(imageUrl);
            } catch (error) {
              console.warn("Failed to delete gallery image:", imageUrl);
            }
          }
        }

        // Upload new images
        console.log(
          `Uploading ${section.imageFiles.length} new images for section ${sectionIndex}`
        );
        for (const file of section.imageFiles) {
          if (file.size > 0) {
            console.log(`Uploading file: ${file.name}, size: ${file.size}`);
            const uploadResult = await uploadToSpaces({
              file,
              folderName: "campaigns/gallery",
            });
            console.log(`Upload result:`, uploadResult);
            if (uploadResult.success && uploadResult.relativePath) {
              sectionImageUrls.push(uploadResult.relativePath);
            }
          }
        }

        console.log(
          `Final images for section ${sectionIndex}:`,
          sectionImageUrls
        );

        if (section.titles.length > 0) {
          if (sectionImageUrls.length > 0) {
            gallerySections.push({
              title: section.titles[0],
              titles: section.titles,
              images: sectionImageUrls,
              image_titles: [],
              button_enabled: section.button_enabled || false,
              button_text: section.button_text || "",
              button_position: section.button_position || "bottom",
            });
            console.log(`✓ Added section ${sectionIndex} to gallerySections`);
          } else {
            console.log(`✗ Skipped section ${sectionIndex} - no images`);
          }
        } else {
          console.log(`✗ Skipped section ${sectionIndex} - no titles`);
        }
      }
      console.log(
        "=== Final gallery sections ===",
        JSON.stringify(gallerySections, null, 2)
      );

      // Build update data from FormData
      const regularPrice = parseFloat(formData.get("regular_price") as string);
      const offerPriceStr = formData.get("offer_price") as string;
      const offerPrice = offerPriceStr ? parseFloat(offerPriceStr) : undefined;

      // Validate offer_price here before sending to Mongoose
      if (
        offerPrice !== undefined &&
        offerPrice > 0 &&
        offerPrice >= regularPrice
      ) {
        throw new BadRequestError(
          "Offer price must be less than regular price"
        );
      }

      updateData = {
        titles: formData.getAll("titles"),
        cover_content_type: formData.get("cover_content_type"),
        cover_images: coverImageUrls,
        cover_youtube_urls: formData.getAll("cover_youtube_urls"),
        gallery_sections: gallerySections,
        gallery_images: [],
        gallery_image_titles: [],
        regular_price: regularPrice,
        offer_price: offerPrice,
        is_show_home_page: formData.get("is_show_home_page") === "true",
        ending_date: formData.get("ending_date"),
        product_variants: formData.getAll("product_variants"),
        status: formData.get("status") || "active",
        countdown_duration:
          (formData.get("countdown_duration") as string) || "",
        gift_product: null,
      };

      // Optional gift/bonus product (sent as a JSON string). Always assign
      // (null when cleared) so removing the gift on edit works.
      const rawGiftProduct = formData.get("gift_product");
      if (
        rawGiftProduct &&
        typeof rawGiftProduct === "string" &&
        rawGiftProduct.trim()
      ) {
        try {
          const parsedGift = JSON.parse(rawGiftProduct);
          if (
            parsedGift &&
            parsedGift.product_id &&
            Array.isArray(parsedGift.variant_ids) &&
            parsedGift.variant_ids.length > 0
          ) {
            updateData.gift_product = {
              product_id: parsedGift.product_id,
              variant_ids: parsedGift.variant_ids,
              price: parseFloat(parsedGift.price) || 0,
              required_quantity:
                Math.max(1, parseInt(parsedGift.required_quantity, 10) || 1),
              gift_quantity:
                Math.max(1, parseInt(parsedGift.gift_quantity, 10) || 1),
            };
          }
        } catch {
          // Ignore malformed gift payloads
        }
      }
    } else {
      // Handle JSON request (backward compatibility)
      updateData = await validateRequestBody(request, updateCampaignSchema);
    }

    // Update campaign
    const campaign = await CampaignModel.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!campaign) {
      throw new NotFoundError("Campaign not found");
    }

    // Handle product variant updates if product_variants field is being updated
    if (updateData.product_variants) {
      const oldVariantIds = existingCampaign.product_variants || [];
      const newVariantIds = updateData.product_variants;

      // Convert to strings for easier comparison
      const oldVariantIdsStr = oldVariantIds.map(
        (id: mongoose.Types.ObjectId | string) => id.toString()
      );
      const newVariantIdsStr = newVariantIds; // Already strings from validation

      // Find added and removed variants
      const addedVariants = newVariantIds.filter(
        (id: string) => !oldVariantIdsStr.includes(id)
      );
      const removedVariants = oldVariantIds.filter(
        (id: mongoose.Types.ObjectId | string) =>
          !newVariantIdsStr.includes(id.toString())
      );

      // Update campaigned status for added variants
      if (addedVariants.length > 0) {
        await updateCampaignedProductStatus(addedVariants);
      }

      // Remove campaigned status for removed variants (if they're not in other campaigns)
      if (removedVariants.length > 0) {
        await removeCampaignedProductStatus(removedVariants);
      }
    }

    return createSuccessResponse(campaign.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid campaign ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Get campaign before deletion to access product variants
    const campaign = await CampaignModel.findById(id);

    if (!campaign) {
      throw new NotFoundError("Campaign not found");
    }

    // Store product variants before deletion
    const variantIds = campaign.product_variants || [];

    // Delete campaign
    await CampaignModel.findByIdAndDelete(id);

    // Remove campaigned status from products if they're not in other campaigns
    if (variantIds.length > 0) {
      await removeCampaignedProductStatus(variantIds);
    }

    return createSuccessResponse({ message: "Campaign deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
