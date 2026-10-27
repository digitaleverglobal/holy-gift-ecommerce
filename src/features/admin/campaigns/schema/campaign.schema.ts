import mongoose, { Schema } from "mongoose";
import { ICampaign } from "../types/campaign.types";

const campaignSchema = new Schema<ICampaign>(
  {
    titles: {
      type: [String],
      required: [true, "At least one title is required"],
      validate: {
        validator: function (titles: string[]) {
          return (
            titles.length >= 1 &&
            titles.every((title) => title.trim().length >= 2)
          );
        },
        message:
          "At least one title is required and each title must be at least 2 characters long",
      },
    },
    slug: {
      type: String,
      required: [true, "Campaign slug is required"],
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    // Cover content type and data
    cover_content_type: {
      type: String,
      enum: {
        values: ["images", "youtube"],
        message: "Cover content type must be either 'images' or 'youtube'",
      },
      required: false, // Made optional
    },
    cover_images: {
      type: [String],
      default: [],
      validate: {
        validator: function (this: ICampaign, images: string[]) {
          // Only validate if cover_content_type is explicitly set to "images"
          if (this.cover_content_type === "images") {
            return images.length >= 1;
          }
          return true;
        },
        message:
          "At least one cover image is required when cover content type is 'images'",
      },
    },
    cover_youtube_urls: {
      type: [String],
      default: [],
      validate: {
        validator: function (this: ICampaign, urls: string[]) {
          // Only validate if cover_content_type is explicitly set to "youtube"
          if (this.cover_content_type === "youtube") {
            return urls.length >= 1;
          }
          return true;
        },
        message:
          "At least one YouTube URL is required when cover content type is 'youtube'",
      },
    },
    // Multiple gallery sections
    gallery_sections: {
      type: [
        {
          title: {
            type: String,
            required: [true, "Gallery section title is required"],
            trim: true,
            minlength: [
              2,
              "Gallery section title must be at least 2 characters long",
            ],
          },
          titles: {
            type: [String],
            default: [],
            validate: {
              validator: function (titles: string[]) {
                return (
                  titles.length >= 1 &&
                  titles.every((title) => title.trim().length >= 2)
                );
              },
              message:
                "At least one section title is required and each title must be at least 2 characters long",
            },
          },
          images: {
            type: [String],
            default: [],
            validate: {
              validator: function (images: string[]) {
                return images.length >= 1;
              },
              message:
                "At least one image is required for each gallery section",
            },
          },
          image_titles: {
            type: [String],
            default: [],
          },
          button_enabled: {
            type: Boolean,
            default: false,
          },
          button_text: {
            type: String,
            trim: true,
          },
          button_position: {
            type: String,
            enum: ["top", "bottom"],
            default: "bottom",
          },
        },
      ],
      default: [],
    },
    // Backward compatibility - deprecated fields
    gallery_images: {
      type: [String],
      default: [],
    },
    gallery_image_titles: {
      type: [String],
      default: [],
    },
    // Pricing
    regular_price: {
      type: Number,
      required: [true, "Regular price is required"],
      min: [0, "Regular price cannot be negative"],
    },
    offer_price: {
      type: Number,
      min: [0, "Offer price cannot be negative"],
      validate: {
        validator: function (this: ICampaign, price: number) {
          // Only validate if offer_price is provided and greater than 0
          if (price !== undefined && price !== null && price > 0) {
            // In updates, regular_price might not be in 'this' yet, so we need to check
            const regularPrice = this.regular_price;
            if (regularPrice !== undefined && regularPrice !== null) {
              return price < regularPrice;
            }
            // If regular_price is not available yet, skip validation (will be validated on save)
            return true;
          }
          return true;
        },
        message: "Offer price must be less than regular price",
      },
    },
    is_show_home_page: {
      type: Boolean,
      default: false,
    },
    ending_date: {
      type: Date,
      required: [true, "Campaign ending date is required"],
      validate: {
        validator: function (date: Date) {
          return date > new Date();
        },
        message: "Campaign ending date must be in the future",
      },
    },
    countdown_duration: {
      type: String,
      trim: true,
      validate: {
        validator: function (duration: string) {
          if (!duration) return true; // Optional field
          // Validate format like "2d 3h" or "12h" or "5d" or "30m"
          const regex = /^(\d+d\s*)?(\d+h\s*)?(\d+m)?$/;
          return regex.test(duration.trim());
        },
        message:
          "Invalid countdown duration format. Use format like '2d 3h' or '12h' or '5d' or '30m'",
      },
    },
    product_variants: {
      type: [Schema.Types.ObjectId],
      ref: "ProductVariant",
      default: [],
      validate: {
        validator: function (variants: mongoose.Types.ObjectId[]) {
          return variants.length >= 1;
        },
        message: "At least one product variant is required",
      },
    },
    // Optional gift/bonus product — added to the order at `price` no matter
    // which campaign product the customer picks (see /api/order). The admin
    // picks the product and which of its variants are giftable; the
    // customer chooses one of those variants at checkout.
    gift_product: {
      type: {
        product_id: {
          type: Schema.Types.ObjectId,
          ref: "Product",
          required: [true, "Gift product is required"],
        },
        variant_ids: {
          type: [Schema.Types.ObjectId],
          ref: "ProductVariant",
          validate: {
            validator: function (variantIds: mongoose.Types.ObjectId[]) {
              return variantIds.length >= 1;
            },
            message: "At least one gift variant is required",
          },
        },
        price: {
          type: Number,
          required: [true, "Gift product price is required"],
          min: [0, "Gift product price cannot be negative"],
        },
        // Buy X get Y — X campaign-product units unlock Y gift units
        required_quantity: {
          type: Number,
          min: [1, "Required quantity must be at least 1"],
          default: 1,
        },
        gift_quantity: {
          type: Number,
          min: [1, "Gift quantity must be at least 1"],
          default: 1,
        },
      },
      default: null,
      _id: false,
    },
    status: {
      type: String,
      enum: {
        values: ["active", "inactive", "expired"],
        message: "Status must be either active, inactive, or expired",
      },
      default: "active",
    },
    // Tracking fields
    views: {
      type: Number,
      default: 0,
      min: [0, "Views cannot be negative"],
    },
    clicks: {
      type: Number,
      default: 0,
      min: [0, "Clicks cannot be negative"],
    },
    conversion_count: {
      type: Number,
      default: 0,
      min: [0, "Conversion count cannot be negative"],
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      virtuals: true,
    },
  }
);

// Pre-save middleware to handle product variant status updates on campaign status changes
campaignSchema.pre("findOneAndUpdate", async function () {
  try {
    const update = this.getUpdate() as any;

    // Validate offer_price vs regular_price for updates
    if (
      update.offer_price !== undefined &&
      update.regular_price !== undefined
    ) {
      if (
        update.offer_price > 0 &&
        update.offer_price >= update.regular_price
      ) {
        throw new Error("Offer price must be less than regular price");
      }
    } else if (update.offer_price !== undefined && update.offer_price > 0) {
      // If only offer_price is being updated, check against existing regular_price
      const docToUpdate = await this.model.findOne(this.getQuery());
      if (docToUpdate && update.offer_price >= docToUpdate.regular_price) {
        throw new Error("Offer price must be less than regular price");
      }
    } else if (update.regular_price !== undefined) {
      // If only regular_price is being updated, check against existing offer_price
      const docToUpdate = await this.model.findOne(this.getQuery());
      if (
        docToUpdate &&
        docToUpdate.offer_price > 0 &&
        docToUpdate.offer_price >= update.regular_price
      ) {
        throw new Error("Offer price must be less than regular price");
      }
    }

    // Only handle status updates
    if (update.status) {
      const docToUpdate = await this.model.findOne(this.getQuery());

      if (
        docToUpdate &&
        docToUpdate.product_variants &&
        docToUpdate.product_variants.length > 0
      ) {
        // Import the utility function dynamically to avoid circular imports
        const { removeCampaignedProductStatus } = await import(
          "@/features/admin/campaigns/lib/utils/campaignProductUtils"
        );

        // If campaign is being deactivated, update product variant status
        if (update.status === "inactive" || update.status === "expired") {
          await removeCampaignedProductStatus(docToUpdate.product_variants);
        }
        // If campaign is being activated, mark products as campaigned
        else if (
          update.status === "active" &&
          docToUpdate.status !== "active"
        ) {
          const { updateCampaignedProductStatus } = await import(
            "@/features/admin/campaigns/lib/utils/campaignProductUtils"
          );
          await updateCampaignedProductStatus(docToUpdate.product_variants);
        }
      }
    }
  } catch (error) {
    console.error("Error in campaign pre-save middleware:", error);
    // Re-throw validation errors
    if (
      error instanceof Error &&
      error.message.includes("Offer price must be less than regular price")
    ) {
      throw error;
    }
    // Don't throw other errors to prevent campaign update from failing
  }
});

// Prevent duplicate model compilation
export const CampaignModel =
  mongoose.models.Campaign ||
  mongoose.model<ICampaign>("Campaign", campaignSchema);
