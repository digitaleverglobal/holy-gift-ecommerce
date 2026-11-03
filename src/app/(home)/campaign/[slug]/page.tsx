import { notFound } from "next/navigation";
import { getCampaignBySlug } from "@/features/admin/campaigns/lib/api/getCampaignsServer";
import { ProductLanding } from "@/features/client/product/components/ProductLanding";
import { getProductBySlug } from "@/features/admin/products/lib/api/productService";
import { getSiteSettings } from "@/lib/site-settings/server";

// Force dynamic rendering
export const dynamic = "force-dynamic";
export const revalidate = 0;

interface CampaignPageProps {
  params: Promise<{
    slug: string;
  }>;
}

async function getCampaign(slug: string) {
  try {
    const campaign = await getCampaignBySlug(slug);
    return campaign.success ? campaign.data : null;
  } catch (error) {
    console.error("Error fetching campaign:", error);
    return null;
  }
}

function stripHtml(html: string | undefined) {
  if (!html) return "";
  const withoutTags = html.replace(/<[^>]*>/g, "");
  return withoutTags
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export async function generateMetadata({ params }: CampaignPageProps) {
  const { slug } = await params;
  const campaign = await getCampaign(slug);

  if (!campaign) {
    return {
      title: "Campaign Not Found",
    };
  }

  const rawTitle = campaign.titles[0] || "Campaign";
  const title = stripHtml(rawTitle).trim() || "Campaign";

  return {
    title: `${title} - ${(await getSiteSettings()).siteName} Campaign`,
    description: `Special campaign: ${title}`,
  };
}

export default async function CampaignPage({ params }: CampaignPageProps) {
  const { slug } = await params;
  const campaign = await getCampaign(slug);

  if (!campaign) {
    notFound();
  }

  // Get the first product variant's product for display
  const firstVariant = campaign.product_variants?.[0] as any;
  let product = null;

  if (
    firstVariant &&
    typeof firstVariant === "object" &&
    firstVariant.product_id
  ) {
    const productId =
      typeof firstVariant.product_id === "object"
        ? firstVariant.product_id._id
        : firstVariant.product_id;

    if (productId) {
      const productSlug =
        typeof firstVariant.product_id === "object"
          ? firstVariant.product_id.slug
          : null;

      if (productSlug) {
        try {
          const productData = await getProductBySlug(productSlug);
          product = productData.success ? productData.data : null;
        } catch (error) {
          console.error("Error fetching product:", error);
        }
      }
    }
  }

  if (!product) {
    notFound();
  }

  // Transform campaign data to match expected campaignData structure
  const campaignData = {
    campaigns: [
      {
        ...campaign,
        products:
          campaign.product_variants?.map((variant: any) => ({
            variant_id: variant._id,
            sku: variant.SKU,
            variant_price: {
              regular: variant.regular_price,
              special: variant.special_price,
            },
            stock: variant.stock,
            product: {
              _id: variant.product_id._id,
              title: variant.product_id.title,
              slug: variant.product_id.slug || product.slug,
              images: variant.product_id.images || [],
              category: variant.product_id.category_id
                ? {
                    _id: variant.product_id.category_id,
                    title: "",
                    slug: "",
                  }
                : null,
              brand: null,
              price: {
                regular: variant.regular_price,
                special: variant.special_price,
              },
            },
          })) || [],
      },
    ],
    immediate_campaign: {
      ...campaign,
      products:
        campaign.product_variants?.map((variant: any) => ({
          variant_id: variant._id,
          sku: variant.SKU,
          variant_price: {
            regular: variant.regular_price,
            special: variant.special_price,
          },
          stock: variant.stock,
          product: {
            _id: variant.product_id._id,
            title: variant.product_id.title,
            slug: variant.product_id.slug || product.slug,
            images: variant.product_id.images || [],
            category: variant.product_id.category_id
              ? {
                  _id: variant.product_id.category_id,
                  title: "",
                  slug: "",
                }
              : null,
            brand: null,
            price: {
              regular: variant.regular_price,
              special: variant.special_price,
            },
          },
        })) || [],
    },
    product: {
      _id: product._id,
      title: product.title,
      slug: product.slug,
    },
    total: 1,
    meta: {
      fetched_at: new Date().toISOString(),
      filter_criteria: {
        status: "active",
        not_expired: true,
        contains_product_variants: campaign.product_variants?.length || 0,
      },
    },
  };

  return (
    <div className="min-h-screen bg-[url('/bg1.jpg')] bg-no-repeat bg-cover">
      <main className="pb-4 bg-white/85">
        <ProductLanding
          product={product}
          campaignData={campaignData as any}
          enableCampaignGift
        />
      </main>
    </div>
  );
}
