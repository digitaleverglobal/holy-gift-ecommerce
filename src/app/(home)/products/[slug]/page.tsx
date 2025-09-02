import { Footer } from "@/features/product/components/footer";
import { Navigation } from "@/features/product/components/navigation";
import { ProductDetails } from "@/features/product/components/product-details";
import { RelatedProducts } from "@/features/product/components/related-products";
import { getProductBySlug } from "@/features/admin/products/lib/api/productService";
import { notFound } from "next/navigation";

interface ProductPageProps {
  params: Promise<{
    slug: string;
  }>;
}

async function getProduct(slug: string) {
  try {
    const product = await getProductBySlug(slug);
    return product.success ? product.data : null;
  } catch (error) {
    console.error("Error fetching product:", error);
    return null;
  }
}

export async function generateMetadata({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    return {
      title: "Product Not Found",
    };
  }

  return {
    title: `${product.title} - HolyGift`,
    description: product.short_description || product.long_description || "",
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    notFound();
  }

  return (
    <div className="min-h-screen">
      <Navigation />
      <main>
        <ProductDetails product={product} />
        <RelatedProducts
          currentProductId={product._id}
          category={
            typeof product.category_id === "object"
              ? product.category_id._id
              : product.category_id
          }
        />
      </main>
      <Footer />
    </div>
  );
}
