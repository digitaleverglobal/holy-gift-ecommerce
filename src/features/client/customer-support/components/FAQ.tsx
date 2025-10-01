import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, HelpCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState } from "react";

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

const faqData: FAQItem[] = [
  {
    id: "1",
    question: "How do I reset my password?",
    answer:
      "To reset your password, click on the 'Forgot Password' link on the login page. Enter your email address and we'll send you a reset link within 5 minutes. If you don't receive it, check your spam folder or contact support.",
    category: "Account",
  },
  {
    id: "2",
    question: "How can I update my billing information?",
    answer:
      "Go to your Account Settings > Billing & Payment section. Here you can update your credit card information, billing address, and view your payment history. Changes take effect immediately for future billing cycles.",
    category: "Billing",
  },
  {
    id: "3",
    question: "What are your support hours?",
    answer:
      "Our support team is available Monday through Friday, 9 AM to 6 PM EST. We typically respond to tickets within 24-48 hours. For urgent issues, please mark your ticket as 'High Priority'.",
    category: "Support",
  },
  {
    id: "4",
    question: "How do I cancel my subscription?",
    answer:
      "You can cancel your subscription anytime from your Account Settings > Subscription page. Your account will remain active until the end of your current billing period. No refunds are provided for partial periods.",
    category: "Billing",
  },
  {
    id: "5",
    question: "Can I export my data?",
    answer:
      "Yes! Go to Settings > Data Export to download all your data in CSV or JSON format. The export includes all your records, settings, and historical data. Large exports may take a few minutes to generate.",
    category: "Features",
  },
  {
    id: "6",
    question: "Is my data secure?",
    answer:
      "Absolutely. We use enterprise-grade encryption (AES-256) for all data at rest and in transit. Our infrastructure is SOC 2 compliant and regularly audited. We never share your data with third parties without your explicit consent.",
    category: "Security",
  },
  {
    id: "7",
    question: "How do I add team members?",
    answer:
      "Navigate to Team Management in your dashboard and click 'Invite Members'. Enter their email addresses and select their role permissions. They'll receive an invitation email to join your workspace.",
    category: "Features",
  },
  {
    id: "8",
    question: "What happens if I exceed my plan limits?",
    answer:
      "If you approach your plan limits, we'll notify you via email. You can upgrade your plan anytime to avoid service interruption. Temporary overages are typically allowed for 7 days before restrictions apply.",
    category: "Billing",
  },
];

const categories = Array.from(new Set(faqData.map((item) => item.category)));

export function FAQ() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const filteredFAQs = faqData.filter((item) => {
    const matchesSearch =
      item.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory =
      !selectedCategory || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="text-center space-y-3 sm:space-y-4">
        <div className="flex justify-center">
          <div className="p-2 sm:p-3 bg-primary/10 rounded-full">
            <HelpCircle className="h-6 w-6 sm:h-8 sm:w-8 text-primary" />
          </div>
        </div>
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold mb-2">
            Frequently Asked Questions
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto px-4">
            Find quick answers to common questions. Can't find what you're
            looking for? Feel free to send us a message below.
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <Card className="shadow-card border border-slate-400">
        <CardContent className="p-4 sm:p-6">
          <div className="space-y-3 sm:space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search frequently asked questions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-background h-10 sm:h-11 text-sm sm:text-base"
              />
            </div>

            <div className="flex flex-wrap gap-1 sm:gap-2">
              <Badge
                variant={selectedCategory === null ? "default" : "secondary"}
                className="cursor-pointer hover:bg-primary/20 transition-colors text-xs sm:text-sm px-2 py-1"
                onClick={() => setSelectedCategory(null)}
              >
                All Categories
              </Badge>
              {categories.map((category) => (
                <Badge
                  key={category}
                  variant={
                    selectedCategory === category ? "default" : "secondary"
                  }
                  className="cursor-pointer hover:bg-primary/20 transition-colors text-xs sm:text-sm px-2 py-1"
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* FAQ Items */}
      <Card className="shadow-card border border-slate-300 gap-0">
        <CardHeader className="p-4 sm:p-6">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <HelpCircle className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            {filteredFAQs.length} Question{filteredFAQs.length !== 1 ? "s" : ""}{" "}
            Found
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          {filteredFAQs.length > 0 ? (
            <Accordion type="single" collapsible className="w-full space-y-2">
              {filteredFAQs.map((item) => (
                <AccordionItem
                  key={item.id}
                  value={item.id}
                  className="border rounded-lg px-3 sm:px-4 bg-amber-100"
                >
                  <AccordionTrigger className="text-left hover:no-underline hover:text-primary transition-colors py-3 sm:py-4">
                    <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-3 w-full">
                      <div className="flex-1">
                        <p className="font-medium text-sm sm:text-base text-left">
                          {item.question}
                        </p>
                        <Badge
                          variant="default"
                          className="text-xs mt-1 sm:hidden"
                        >
                          {item.category}
                        </Badge>
                      </div>
                      <Badge
                        variant="default"
                        className="text-xs hidden sm:block"
                      >
                        {item.category}
                      </Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground pt-2 pb-3 sm:pb-4">
                    <div className="pl-3 sm:pl-6 border-l-2 border-primary/20 text-sm sm:text-base">
                      {item.answer}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ) : (
            <div className="text-center py-8 sm:py-12">
              <HelpCircle className="h-8 w-8 sm:h-12 sm:w-12 text-muted-foreground mx-auto mb-3 sm:mb-4" />
              <h3 className="text-base sm:text-lg font-semibold mb-2">
                No results found
              </h3>
              <p className="text-sm sm:text-base text-muted-foreground px-4">
                Try adjusting your search terms or browse all categories
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
