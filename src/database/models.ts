// Centralized model registration
// This file ensures all models are registered before they are used

// Import all models to ensure they are registered
import { AttributeModel } from "@/features/admin/attributes/schema/attribute.schema";
import { AttributeItemModel } from "@/features/admin/attributes/schema/attributeItem.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { VariantAttributeModel } from "@/features/admin/products/schema/variantAttribute.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import CategoryModel from "@/features/admin/categories/schema/categorySchema";
import { BrandModel } from "@/features/admin/brands/schema/brand.schema";

// Export all models for use in other files
export {
  AttributeModel,
  AttributeItemModel,
  ProductVariantModel,
  VariantAttributeModel,
  ProductModel,
  CategoryModel,
  BrandModel,
};

// This function ensures all models are registered
export function ensureModelsRegistered() {
  // The act of importing the models above ensures they are registered
  // This function can be called to explicitly ensure registration
  return {
    AttributeModel,
    AttributeItemModel,
    ProductVariantModel,
    VariantAttributeModel,
    ProductModel,
    CategoryModel,
    BrandModel,
  };
} 