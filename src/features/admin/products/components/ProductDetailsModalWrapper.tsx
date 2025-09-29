"use client";

import { useState, useEffect } from "react";
import { Product } from "../types/products.types";
import { ProductDetailsModal } from "./ProductDetailsModal";
import { getProductModalData } from "./ProductDetailsModalServer";

interface ProductDetailsModalProps {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggleStatus: (product: Product) => void;
  onDelete: (productId: string) => void;
  onPrintBarcode: (product: Product) => void;
  onEdit: (product: Product) => void;
}

export function ProductDetailsModalWrapper(props: ProductDetailsModalProps) {
  const { product, open } = props;
  const [modalData, setModalData] = useState<Awaited<
    ReturnType<typeof getProductModalData>
  > | null>(null);
  const [loading, setLoading] = useState(false);

  // Fetch data when modal opens and product changes
  useEffect(() => {
    if (product && open) {
      setLoading(true);
      getProductModalData(product._id, product.type === "combo")
        .then(setModalData)
        .catch((error) => {
          console.error("Error loading product modal data:", error);
          setModalData({
            variants: [],
            variantsError: "Failed to load product data",
            comboProducts: [],
            comboError: null,
          });
        })
        .finally(() => setLoading(false));
    }
  }, [product, open]);

  // Reset data when modal closes
  useEffect(() => {
    if (!open) {
      setModalData(null);
    }
  }, [open]);

  if (!product) {
    return null;
  }

  if (loading || !modalData) {
    return (
      <ProductDetailsModal
        {...props}
        variants={[]}
        comboProducts={[]}
        variantsError={loading ? null : "Loading..."}
        comboError={null}
      />
    );
  }

  return (
    <ProductDetailsModal
      {...props}
      variants={modalData.variants}
      comboProducts={modalData.comboProducts}
      variantsError={modalData.variantsError}
      comboError={modalData.comboError}
    />
  );
}
