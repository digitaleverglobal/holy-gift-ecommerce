import { Footer } from "@/features/product/components/footer";
import { Navigation } from "@/features/product/components/navigation";
import { ProductDetails } from "@/features/product/components/product-details";
import { RelatedProducts } from "@/features/product/components/related-products";
import { getProductById, products } from "@/features/product/lib/product-data";
import { notFound } from "next/navigation";

interface ProductPageProps {
  params: {
    id: string;
  };
}

export async function generateStaticParams() {
  return products.map((product) => ({
    id: product.id,
  }));
}

export async function generateMetadata({ params }: ProductPageProps) {
  const product = getProductById(params.id);

  if (!product) {
    return {
      title: "Product Not Found",
    };
  }

  return {
    title: `${product.name} - ModernShop`,
    description: product.description,
  };
}

export default function ProductPage({ params }: ProductPageProps) {
  const product = getProductById(params.id);

  if (!product) {
    notFound();
  }

  return (
    <div className="min-h-screen">
      <Navigation />
      <main>
        <ProductDetails product={product} />
        <RelatedProducts
          currentProductId={product.id}
          category={product.category}
        />
      </main>
      <Footer />
    </div>
  );
}
