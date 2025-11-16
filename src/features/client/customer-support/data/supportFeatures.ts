import { Phone, Clock, Shield } from "lucide-react";

export const getSupportFeatures = (siteConfig?: any) => [
  {
    icon: Phone,
    title: "Direct Contact",
    description: siteConfig?.customer_support_number
      ? `Call: ${siteConfig.customer_support_number}${
          siteConfig.whatsapp_number
            ? ` | WhatsApp: ${siteConfig.whatsapp_number}`
            : ""
        }`
      : "Contact our support team directly",
  },
  {
    icon: Clock,
    title: "24-48 Hour Response",
    description:
      "After creating a support ticket, our team will call you within 24-48 hours",
  },
  {
    icon: Shield,
    title: "Secure & Reliable",
    description:
      "Your information is protected with enterprise-grade security and privacy",
  },
];

// Fallback for backward compatibility
export const supportFeatures = [
  {
    icon: Phone,
    title: "Direct Contact",
    description: "Contact our support team directly",
  },
  {
    icon: Clock,
    title: "24-48 Hour Response",
    description:
      "After creating a support ticket, our team will call you within 24-48 hours",
  },
  {
    icon: Shield,
    title: "Secure & Reliable",
    description:
      "Your information is protected with enterprise-grade security and privacy",
  },
];
