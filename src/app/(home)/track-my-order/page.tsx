import { Metadata } from "next";
import TrackMyOrderPage from "@/features/client/order-tracking/components/TrackMyOrderPage";
import { getSiteSettings } from "@/lib/site-settings/server";

export async function generateMetadata(): Promise<Metadata> {
  const { siteName } = await getSiteSettings();
  const title = `Track My Order - ${siteName}`;
  const description = `Track your order status with ${siteName}. Get real-time updates on your order delivery.`;
  return {
    title,
    description: `Track your order status with ${siteName}. Enter your phone number or order number to get real-time updates on your order delivery status.`,
    keywords: [
      "track order",
      "order status",
      "delivery tracking",
      siteName,
      "order tracking Bangladesh",
    ],

    openGraph: {
      title,
      description,
      type: "website",
    },

    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default function TrackOrderPage() {
  return <TrackMyOrderPage />;
}
