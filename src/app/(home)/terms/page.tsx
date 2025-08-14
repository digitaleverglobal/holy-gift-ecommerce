import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { Card, CardContent } from "@/components/ui/card";
import { Footer } from "@/features/product/components/footer";
import { Navigation } from "@/features/product/components/navigation";

export default function TermsPage() {
  return (
    <div className="min-h-screen">
      <Navigation />
      <main className="py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Terms and Conditions", href: "/terms" },
            ]}
          />

          <div className="mt-8">
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold text-foreground mb-4">
                Terms and Conditions
              </h1>
              <p className="text-muted-foreground">
                Last updated: January 2024
              </p>
            </div>

            <Card>
              <CardContent className="p-8 prose prose-gray max-w-none">
                <h2 className="text-2xl font-bold mb-4">Acceptance of Terms</h2>
                <p className="mb-6">
                  By accessing and using ModernShop, you accept and agree to be
                  bound by the terms and provision of this agreement. If you do
                  not agree to abide by the above, please do not use this
                  service.
                </p>

                <h2 className="text-2xl font-bold mb-4">Use License</h2>
                <p className="mb-4">
                  Permission is granted to temporarily download one copy of the
                  materials on ModernShop's website for personal, non-commercial
                  transitory viewing only. This is the grant of a license, not a
                  transfer of title, and under this license you may not:
                </p>
                <ul className="mb-6">
                  <li>Modify or copy the materials</li>
                  <li>
                    Use the materials for any commercial purpose or for any
                    public display
                  </li>
                  <li>
                    Attempt to reverse engineer any software contained on the
                    website
                  </li>
                  <li>
                    Remove any copyright or other proprietary notations from the
                    materials
                  </li>
                </ul>

                <h2 className="text-2xl font-bold mb-4">Product Information</h2>
                <p className="mb-6">
                  We strive to provide accurate product information, but we do
                  not warrant that product descriptions or other content is
                  accurate, complete, reliable, current, or error-free. Prices
                  and availability are subject to change without notice.
                </p>

                <h2 className="text-2xl font-bold mb-4">Orders and Payment</h2>
                <p className="mb-4">
                  By placing an order, you agree to provide accurate and
                  complete information. We reserve the right to:
                </p>
                <ul className="mb-6">
                  <li>Refuse or cancel any order</li>
                  <li>Limit quantities purchased</li>
                  <li>Verify information before processing orders</li>
                  <li>Modify or discontinue products without notice</li>
                </ul>

                <h2 className="text-2xl font-bold mb-4">
                  Shipping and Delivery
                </h2>
                <p className="mb-6">
                  Delivery times are estimates and not guaranteed. We are not
                  responsible for delays caused by shipping carriers or
                  circumstances beyond our control. Risk of loss passes to you
                  upon delivery to the carrier.
                </p>

                <h2 className="text-2xl font-bold mb-4">Returns and Refunds</h2>
                <p className="mb-6">
                  We offer a 7-day return policy for most items. Products must
                  be returned in original condition with all packaging and tags.
                  Refunds will be processed within 7-10 business days after we
                  receive the returned item.
                </p>

                <h2 className="text-2xl font-bold mb-4">
                  Limitation of Liability
                </h2>
                <p className="mb-6">
                  In no event shall ModernShop or its suppliers be liable for
                  any damages (including, without limitation, damages for loss
                  of data or profit, or due to business interruption) arising
                  out of the use or inability to use the materials on
                  ModernShop's website.
                </p>

                <h2 className="text-2xl font-bold mb-4">Governing Law</h2>
                <p className="mb-6">
                  These terms and conditions are governed by and construed in
                  accordance with the laws of Bangladesh and you irrevocably
                  submit to the exclusive jurisdiction of the courts in that
                  State or location.
                </p>

                <h2 className="text-2xl font-bold mb-4">Contact Information</h2>
                <p className="mb-4">
                  If you have any questions about these Terms and Conditions,
                  please contact us at:
                </p>
                <div className="bg-muted p-4 rounded-lg">
                  <p>
                    <strong>Email:</strong> legal@modernshop.com
                  </p>
                  <p>
                    <strong>Phone:</strong> +880 1234-567890
                  </p>
                  <p>
                    <strong>Address:</strong> ModernShop, Dhaka, Bangladesh
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
