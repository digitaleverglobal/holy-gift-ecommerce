import { ProductDetails } from "@/features/client/product/components/ProductDetails";
import { RelatedProducts } from "@/features/client/product/components/RelatedProducts";
import { getProductBySlug } from "@/features/admin/products/lib/api/productService";
import { notFound } from "next/navigation";
import { getProductCampaignServer } from "@/lib/api/getProductCampaignServer";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";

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

  // Fetch campaign data on server
  let campaignData = null;
  // try {
  //   campaignData = await getProductCampaignServer(product.slug);
  // } catch (error) {
  //   console.error("Error fetching campaigns:", error);
  //   // Campaign data is optional, continue without it
  // }

  return (
    <div className="min-h-screen bg-[url('/bg1.jpg')] bg-no-repeat bg-cover">
      <main className="pb-4 bg-white/85">
        {/* Breadcrumbs */}
        <div className="max-w-7xl mx-auto px-4 py-4">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Categories", href: "/categories" },
              {
                label:
                  typeof product.category_id === "object"
                    ? product.category_id.title
                    : "Products",
                href: `/categories/${
                  typeof product.category_id === "object"
                    ? product.category_id.slug
                    : product.category_id
                }`,
              },
              { label: product.title, href: `/products/${product.slug}` },
            ]}
          />
        </div>
        <ProductDetails product={product} campaignData={campaignData} />
        <RelatedProducts
          currentProductId={product._id}
          category={
            typeof product.category_id === "object"
              ? product.category_id._id
              : product.category_id
          }
        />
      </main>
    </div>
  );
}
