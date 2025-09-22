// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import { Textarea } from "@/components/ui/textarea";
// import {
//   Phone,
//   Mail,
//   MessageCircle,
//   HelpCircle,
//   Truck,
//   CreditCard,
//   RotateCcw,
// } from "lucide-react";
// import { Navigation } from "@/features/product/components/navigation";
// import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
// import { Footer } from "@/features/product/components/footer";

// const faqs = [
//   {
//     question: "How long does shipping take?",
//     answer:
//       "Inside Dhaka: 1-2 business days. Outside Dhaka: 3-5 business days. We'll send you tracking information once your order ships.",
//   },
//   {
//     question: "What payment methods do you accept?",
//     answer:
//       "We accept Cash on Delivery, SSL Commerze (credit/debit cards), and bKash mobile payments.",
//   },
//   {
//     question: "Can I return or exchange items?",
//     answer:
//       "Yes! We offer a 7-day return policy for most items. Products must be in original condition with tags attached.",
//   },
//   {
//     question: "How can I track my order?",
//     answer:
//       "Once your order ships, we'll send you a tracking number via SMS and email. You can use this to track your package.",
//   },
//   {
//     question: "Do you offer warranties on products?",
//     answer:
//       "Yes, most of our products come with manufacturer warranties. Warranty terms vary by product and are listed on each product page.",
//   },
//   {
//     question: "How do I cancel my order?",
//     answer:
//       "You can cancel your order within 1 hour of placing it by calling our support team. After that, the order enters processing and cannot be cancelled.",
//   },
// ];

// export default function SupportPage() {
//   return (
//     <div className="min-h-screen">
//       <Navigation />
//       <main className="py-8">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
//           <Breadcrumbs
//             items={[
//               { label: "Home", href: "/" },
//               { label: "Support", href: "/support" },
//             ]}
//           />

//           <div className="mt-8">
//             {/* Header */}
//             <div className="text-center mb-12">
//               <h1 className="text-4xl font-bold text-foreground mb-4">
//                 Customer Support
//               </h1>
//               <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
//                 We're here to help! Find answers to common questions or get in
//                 touch with our support team.
//               </p>
//             </div>

//             <h2 className="text-2xl font-bold mb-6">Get in Touch</h2>
//             <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
//               {/* Contact Methods */}
//               <div className="lg:col-span-1">
//                 <div className="space-y-4">
//                   <Card>
//                     <CardContent className="p-6">
//                       <div className="flex items-center space-x-4">
//                         <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
//                           <Phone className="w-6 h-6 text-primary" />
//                         </div>
//                         <div>
//                           <h3 className="font-semibold">Phone Support</h3>
//                           <p className="text-muted-foreground">
//                             +880 1234-567890
//                           </p>
//                           <p className="text-sm text-muted-foreground">
//                             9 AM - 9 PM, 7 days a week
//                           </p>
//                         </div>
//                       </div>
//                     </CardContent>
//                   </Card>

//                   <Card>
//                     <CardContent className="p-6">
//                       <div className="flex items-center space-x-4">
//                         <div className="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center">
//                           <Mail className="w-6 h-6 text-accent" />
//                         </div>
//                         <div>
//                           <h3 className="font-semibold">Email Support</h3>
//                           <p className="text-muted-foreground">
//                             support@HolyGift.com
//                           </p>
//                           <p className="text-sm text-muted-foreground">
//                             Response within 24 hours
//                           </p>
//                         </div>
//                       </div>
//                     </CardContent>
//                   </Card>

//                   <Card>
//                     <CardContent className="p-6">
//                       <div className="flex items-center space-x-4">
//                         <div className="w-12 h-12 bg-chart-3/10 rounded-full flex items-center justify-center">
//                           <MessageCircle className="w-6 h-6 text-chart-3" />
//                         </div>
//                         <div>
//                           <h3 className="font-semibold">Live Chat</h3>
//                           <p className="text-muted-foreground">
//                             Available on website
//                           </p>
//                           <p className="text-sm text-muted-foreground">
//                             9 AM - 6 PM, Mon-Fri
//                           </p>
//                         </div>
//                       </div>
//                     </CardContent>
//                   </Card>
//                 </div>

//                 {/* Quick Help */}
//                 <div className="mt-8">
//                   <h3 className="text-lg font-semibold mb-4">Quick Help</h3>
//                   <div className="grid grid-cols-1 gap-3">
//                     <Button
//                       variant="outline"
//                       className="justify-start bg-transparent"
//                     >
//                       <Truck className="w-4 h-4 mr-2" />
//                       Track My Order
//                     </Button>
//                     <Button
//                       variant="outline"
//                       className="justify-start bg-transparent"
//                     >
//                       <RotateCcw className="w-4 h-4 mr-2" />
//                       Return Request
//                     </Button>
//                     <Button
//                       variant="outline"
//                       className="justify-start bg-transparent"
//                     >
//                       <CreditCard className="w-4 h-4 mr-2" />
//                       Payment Issues
//                     </Button>
//                   </div>
//                 </div>
//               </div>

//               {/* Contact Form */}
//               <div className="lg:col-span-2">
//                 <Card>
//                   <CardHeader>
//                     <CardTitle>Send us a Message</CardTitle>
//                   </CardHeader>
//                   <CardContent className="space-y-4">
//                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//                       <div>
//                         <Label htmlFor="firstName">First Name</Label>
//                         <Input
//                           id="firstName"
//                           placeholder="Enter your first name"
//                         />
//                       </div>
//                       <div>
//                         <Label htmlFor="lastName">Last Name</Label>
//                         <Input
//                           id="lastName"
//                           placeholder="Enter your last name"
//                         />
//                       </div>
//                     </div>

//                     <div>
//                       <Label htmlFor="email">Email</Label>
//                       <Input
//                         id="email"
//                         type="email"
//                         placeholder="Enter your email"
//                       />
//                     </div>

//                     <div>
//                       <Label htmlFor="phone">Phone Number</Label>
//                       <Input id="phone" placeholder="Enter your phone number" />
//                     </div>

//                     <div>
//                       <Label htmlFor="subject">Subject</Label>
//                       <Input
//                         id="subject"
//                         placeholder="What can we help you with?"
//                       />
//                     </div>

//                     <div>
//                       <Label htmlFor="message">Message</Label>
//                       <Textarea
//                         id="message"
//                         placeholder="Please describe your issue or question in detail..."
//                         rows={5}
//                       />
//                     </div>

//                     <Button className="w-full">Send Message</Button>
//                   </CardContent>
//                 </Card>
//               </div>
//             </div>

//             {/* FAQ Section */}
//             <div>
//               <h2 className="text-2xl font-bold text-center mb-8">
//                 Frequently Asked Questions
//               </h2>
//               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//                 {faqs.map((faq, index) => (
//                   <Card key={index}>
//                     <CardContent className="p-6">
//                       <div className="flex items-start space-x-3">
//                         <HelpCircle className="w-5 h-5 text-primary mt-1 flex-shrink-0" />
//                         <div>
//                           <h3 className="font-semibold mb-2">{faq.question}</h3>
//                           <p className="text-muted-foreground text-sm leading-relaxed">
//                             {faq.answer}
//                           </p>
//                         </div>
//                       </div>
//                     </CardContent>
//                   </Card>
//                 ))}
//               </div>
//             </div>
//           </div>
//         </div>
//       </main>
//       <Footer />
//     </div>
//   );
// }
import { getSupportCategoriesV2 } from "@/features/admin/support/lib/api/getSupportsServer";
import { CustomerSupport } from "@/features/client/customer-support/components/CustomerSupport";
import React from "react";

const page = async () => {
  const supportCategoryResponse = await getSupportCategoriesV2({
    status: "active",
  });
  return (
    <div>
      <CustomerSupport supportCategoryResponse={supportCategoryResponse} />
    </div>
  );
};

export default page;
