import mongoose, { type Document, Schema } from "mongoose";

export interface IOfferProduct {
  title: string;
  description?: string;
  offer_type: "percentage" | "value" | "free_delivery";
  value?: number; // optional for free_delivery
  validity?: number; // in hours
  products: mongoose.Types.ObjectId[]; // Array of product IDs
  offer_image?: string; // Optional offer image URL
}

export interface IProduct extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  category_id: mongoose.Types.ObjectId;
  brand: mongoose.Types.ObjectId;
  subtitle?: string;
  short_description?: string;
  long_description?: string;
  images: string[];
  slug: string;
  SKU: string;
  regular_price: number;
  special_price?: number;
  // barcode?: string;
  shipping_weight?: number;
  type: "single" | "combo" | "raw-material";
  status: "active" | "inactive";
  is_campaigned_product: boolean;
  payment_option: "partial-payment" | "full-payment" | "no-payment";
  partial_payment_amount?: number;
  is_add_to_cart: boolean;
  free_delivery_eligible: boolean;
  delivery_charge_inside_dhaka?: number | null;
  delivery_charge_outside_dhaka?: number | null;
  gift_product?: {
    product_id: mongoose.Types.ObjectId;
    variant_ids: mongoose.Types.ObjectId[];
    price: number;
    required_quantity?: number;
    gift_quantity?: number;
  } | null;
  offer_products?: IOfferProduct;
  created_at: Date;
  updated_at: Date;
}

const productSchema = new Schema<IProduct>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [2, "Title must be at least 2 characters long"],
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    category_id: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category is required"],
    },
    brand: {
      type: Schema.Types.ObjectId,
      ref: "Brand",
      // required: [true, "Brand is required"],
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: [150, "Subtitle cannot exceed 150 characters"],
    },
    short_description: {
      type: String,
      trim: true,
      maxlength: [500, "Short description cannot exceed 500 characters"],
    },
    long_description: {
      type: String,
      trim: true,
    },
    images: {
      type: [String],
      default: [],
    },
    slug: {
      type: String,
      required: [true, "Slug is required"],
      trim: true,
      lowercase: true,
      match: [
        /^[a-z0-9-]+$/,
        "Slug can only contain lowercase letters, numbers, and hyphens",
      ],
    },
    // SKU: {
    //   type: String,
    //   trim: true,
    //   uppercase: true,
    // },
    regular_price: {
      type: Number,
      required: [true, "Regular price is required"],
      min: [0, "Regular price must be at least 0"],
    },
    special_price: {
      type: Number,
      min: [0, "Special price must be at least 0"],
      validate: {
        validator: function (value: number) {
          if (value && this.regular_price) {
            return value < this.regular_price;
          }
          return true;
        },
        message: "Special price must be less than regular price",
      },
    },
    // barcode: {
    //   type: String,
    //   trim: true,
    //   validate: {
    //     validator: function (value: string) {
    //       if (!value) return true; // Optional field
    //       // Allow alphanumeric barcodes
    //       return /^[A-Za-z0-9]+$/.test(value);
    //     },
    //     message: "Barcode must contain only letters and numbers",
    //   },
    // },
    shipping_weight: {
      type: Number,
      min: [0, "Shipping weight must be at least 0"],
    },
    type: {
      type: String,
      enum: ["single", "combo", "raw-material"],
      default: "single",
    },
    status: {
      type: String,
      enum: {
        values: ["active", "inactive"],
        message: "Status must be either active or inactive",
      },
      default: "active",
    },
    is_campaigned_product: {
      type: Boolean,
      default: false,
    },
    payment_option: {
      type: String,
      enum: {
        values: ["partial-payment", "full-payment", "no-payment"],
        message:
          "Payment option must be either partial-payment, full-payment, or no-payment",
      },
      default: "no-payment",
    },
    partial_payment_amount: {
      type: Number,
      min: [0, "Partial payment amount must be at least 0"],
      validate: {
        validator: function (value: number) {
          // If payment option is partial-payment, this field is required
          if (this.payment_option === "partial-payment") {
            return value !== undefined && value !== null && value > 0;
          }
          return true;
        },
        message:
          "Partial payment amount is required when payment option is partial-payment",
      },
    },
    is_add_to_cart: {
      type: Boolean,
      default: false,
    },
    // Permanent checkout rule. This is intentionally separate from
    // offer_products.free_delivery, which is an earned customer gift.
    free_delivery_eligible: {
      type: Boolean,
      default: false,
    },
    // Per-product delivery charges (inside/outside Dhaka). When set, they
    // compete with the global DeliveryCharge amounts at checkout — the
    // highest value wins (see calculateFreeDeliveryQuote). null = inherit
    // the global charge for that location.
    delivery_charge_inside_dhaka: {
      type: Number,
      min: [0, "Inside Dhaka delivery charge must be at least 0"],
      default: null,
    },
    delivery_charge_outside_dhaka: {
      type: Number,
      min: [0, "Outside Dhaka delivery charge must be at least 0"],
      default: null,
    },
    // Optional gift/bonus product — added to the order when this product is
    // bought (product pages + cart checkout, see /api/order). The admin
    // picks the gift product, which of its variants are giftable, one gift
    // price, and the buy-X-get-Y quantity rule.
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
    offer_products: {
      title: {
        type: String,
        required: false,
      },
      description: {
        type: String,
        required: false,
      },
      offer_type: {
        type: String,
        enum: ["percentage", "value", "free_delivery"],
        required: false,
      },
      value: {
        type: Number,
        required: false,
      },
      validity: {
        type: Number,
        required: false,
      },
      products: {
        type: [Schema.Types.ObjectId],
        ref: "Product",
        required: false,
      },
      offer_image: {
        type: String,
        required: false,
      },
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      virtuals: true,
    },
  },
);

// Indexes
productSchema.index({ title: 1 });
productSchema.index({ slug: 1 }, { unique: true });
// productSchema.index({ SKU: 1 }, { unique: true });
productSchema.index({ category_id: 1 });
productSchema.index({ brand: 1 });
productSchema.index({ status: 1 });
productSchema.index({ type: 1 });
productSchema.index({ created_at: -1 });
productSchema.index({ regular_price: 1 });
productSchema.index({ is_campaigned_product: 1 });
productSchema.index({ free_delivery_eligible: 1 });
productSchema.index({
  title: "text",
  short_description: "text",
  long_description: "text",
});

// Generate slug from title if not provided
productSchema.pre("save", function (next) {
  if (!this.slug && this.title) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .trim();
  }
  next();
});

// Prevent duplicate model compilation
// Delete cached model to ensure schema changes are picked up
if (mongoose.models.Product) {
  delete mongoose.models.Product;
}

export const ProductModel = mongoose.model<IProduct>("Product", productSchema);
