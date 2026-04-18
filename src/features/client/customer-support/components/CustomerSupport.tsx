"use client";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";

import { Headphones } from "lucide-react";
import { FAQ } from "./FAQ";
import { CustomerSupportTicketForm } from "./CustomerSupportTicketForm";
import { SuccessModal } from "./SuccessModal";
import { SupportCategoriesResponse } from "@/features/admin/support/types/supportCategoryTypes";
import { getSupportFeatures } from "../data/supportFeatures";

interface FAQData {
  faqs: Array<{
    _id: string;
    question: string;
    answer: string;
    category: string;
    order?: number;
  }>;
  categories: string[];
  total: number;
}

export function CustomerSupport({
  supportCategoryResponse,
  faqData,
  siteConfig,
}: {
  supportCategoryResponse: SupportCategoriesResponse;
  faqData?: FAQData;
  siteConfig?: any;
}) {
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [submittedTicketNumber, setSubmittedTicketNumber] = useState<string>();

  const handleTicketSuccess = () => {
    // Generate a mock ticket number
    const ticketNumber = `TKT${Date.now().toString().slice(-6)}`;
    setSubmittedTicketNumber(ticketNumber);
    setIsSuccessModalOpen(true);
  };

  // Get dynamic support features based on site config
  const dynamicSupportFeatures = getSupportFeatures(siteConfig);

  return (
    <div className="min-h-screen bg-hero-gradient">
      {/* Hero Section */}
      <section className="py-8 px-4">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <div className="flex justify-center items-center gap-3">
            <div className="p-3 bg-primary/10 rounded-full">
              <Headphones className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-2xl md:text-2xl font-semibold bg-gradient-to-r from-primary via-primary-glow to-primary bg-clip-text text-transparent animate-fade-in">
              How can we help you?
            </h1>
          </div>

          <div className="space-y-4">
            <p className="text-base text-muted-foreground max-w-2xl mx-auto">
              “If you have any questions, please check the{" "}
              <span className="font-semibold text-primary">FAQ</span> section
              below. For additional inquiries, you can create a support ticket
              and our team will get back to you shortly.”
            </p>
          </div>
        </div>
      </section>

      {/* Support Features */}
      <section className="px-4 py-4">
        <div className="max-w-6xl mx-auto">
          {/* Mobile Layout - Stack vertically */}
          <div className="block lg:hidden space-y-6">
            {/* Features Grid for Mobile */}
            <div className="grid grid-cols-1 gap-3 sm:gap-4">
              {dynamicSupportFeatures?.map((feature, index) => (
                <Card
                  key={index}
                  className="text-center hover:shadow-glow transition-all duration-300 animate-fade-in backdrop-blur-sm border border-slate-300 bg-amber-50"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <CardContent className="p-3 sm:p-4 space-y-2 sm:space-y-3">
                    <div className="flex justify-center">
                      <div className="p-2 bg-primary/10 rounded-full">
                        <feature.icon className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                      </div>
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm sm:text-base mb-1">
                        {feature.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-muted-foreground text-center">
                        {feature.description}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            {/* Support Form for Mobile */}
            <CustomerSupportTicketForm
              onSuccess={handleTicketSuccess}
              supportCategoryResponse={supportCategoryResponse}
            />
          </div>

          {/* Desktop Layout - Side by side */}
          <div className="hidden lg:grid lg:grid-cols-4 gap-6">
            <div className="grid grid-rows-3 gap-6 col-span-1">
              {dynamicSupportFeatures?.map((feature, index) => (
                <Card
                  key={index}
                  className="text-center hover:shadow-glow transition-all duration-300 animate-fade-in backdrop-blur-sm border border-slate-300 bg-amber-50"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <CardContent className="p-6 space-y-4">
                    <div className="flex justify-center">
                      <div className="p-3 bg-primary/10 rounded-full">
                        <feature.icon className="h-6 w-6 text-primary" />
                      </div>
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg mb-2">
                        {feature.title}
                      </h3>
                      <p className="text-muted-foreground text-center">
                        {feature.description}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="col-span-3">
              <CustomerSupportTicketForm
                onSuccess={handleTicketSuccess}
                supportCategoryResponse={supportCategoryResponse}
              />
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-8 sm:py-12 px-4 bg-background">
        <div className="max-w-6xl mx-auto">
          <FAQ
            faqs={faqData?.faqs || []}
            categories={faqData?.categories || []}
          />
        </div>
      </section>

      <SuccessModal
        open={isSuccessModalOpen}
        onOpenChange={setIsSuccessModalOpen}
        ticketNumber={submittedTicketNumber}
      />
    </div>
  );
}
