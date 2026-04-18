import { Metadata } from "next";
import TrackMyOrderPage from "@/features/client/order-tracking/components/TrackMyOrderPage";

export const metadata: Metadata = {
  title: "Track My Order - Holy Gift",
  description:
    "Track your order status with Holy Gift. Enter your phone number or order number to get real-time updates on your order delivery status.",
  keywords: [
    "track order",
    "order status",
    "delivery tracking",
    "Holy Gift",
    "order tracking Bangladesh",
  ],

  openGraph: {
    title: "Track My Order - Holy Gift",
    description:
      "Track your order status with Holy Gift. Get real-time updates on your order delivery.",
    type: "website",
  },

  twitter: {
    card: "summary",
    title: "Track My Order - Holy Gift",
    description:
      "Track your order status with Holy Gift. Get real-time updates on your order delivery.",
  },
};

export default function TrackOrderPage() {
  return <TrackMyOrderPage />;
}
