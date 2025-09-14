import mongoose from "mongoose";

export interface IHighlightProductType {
  _id: mongoose.Types.ObjectId;
  title: string;
  title_color: string;
  display_order: number;
  status: "active" | "inactive";
  max_products: number;
  created_at: Date;
  updated_at: Date;
}

export interface IHighlightProduct {
  _id: mongoose.Types.ObjectId;
  highlight_type_id: mongoose.Types.ObjectId;
  product_id: mongoose.Types.ObjectId;
  display_order: number;
  status: "active" | "inactive";
  created_at: Date;
  updated_at: Date;
}

export interface CreateHighlightProductTypeRequest {
  title: string;
  title_color: string;
  display_order: number;
  status?: "active" | "inactive";
  max_products?: number;
}

export interface UpdateHighlightProductTypeRequest {
  title?: string;
  title_color?: string;
  display_order?: number;
  status?: "active" | "inactive";
  max_products?: number;
}

export interface CreateHighlightProductRequest {
  highlight_type_id: string;
  product_id: string;
  display_order: number;
  status?: "active" | "inactive";
}

export interface UpdateHighlightProductRequest {
  highlight_type_id?: string;
  product_id?: string;
  display_order?: number;
  status?: "active" | "inactive";
}

export interface HighlightProductTypeWithProducts
  extends IHighlightProductType {
  products: Array<{
    _id: mongoose.Types.ObjectId;
    product_id: mongoose.Types.ObjectId;
    display_order: number;
    status: "active" | "inactive";
    product: {
      _id: mongoose.Types.ObjectId;
      title: string;
      slug: string;
      images: string[];
      regular_price: number;
      special_price?: number;
      status: "active" | "inactive";
    };
  }>;
}
