import { getSiteSettings } from "@/lib/site-settings/server";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { Card, CardContent } from "@/components/ui/card";

// Force dynamic rendering for this page
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function PrivacyPage() {
  const { siteName, supportEmail } = await getSiteSettings();
  return (
    <div className="min-h-screen">
      <main className="py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Privacy Policy", href: "/privacy" },
            ]}
          />

          <div className="mt-8">
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold text-foreground mb-4">
                Privacy Policy
              </h1>
              <p className="text-muted-foreground">
                Last updated: January 2024
              </p>
            </div>

            <Card>
              <CardContent className="p-8 prose prose-gray max-w-none">
                <h2 className="text-2xl font-bold mb-4">
                  Information We Collect
                </h2>
                <p className="mb-4">
                  We collect information you provide directly to us, such as
                  when you create an account, make a purchase, or contact us for
                  support. This may include:
                </p>
                <ul className="mb-6">
                  <li>Name and contact information</li>
                  <li>Billing and shipping addresses</li>
                  <li>Payment information</li>
                  <li>Order history and preferences</li>
                  <li>Communications with our support team</li>
                </ul>

                <h2 className="text-2xl font-bold mb-4">
                  How We Use Your Information
                </h2>
                <p className="mb-4">We use the information we collect to:</p>
                <ul className="mb-6">
                  <li>Process and fulfill your orders</li>
                  <li>Communicate with you about your orders and account</li>
                  <li>Provide customer support</li>
                  <li>Improve our products and services</li>
                  <li>
                    Send you promotional communications (with your consent)
                  </li>
                  <li>Comply with legal obligations</li>
                </ul>

                <h2 className="text-2xl font-bold mb-4">Information Sharing</h2>
                <p className="mb-4">
                  We do not sell, trade, or otherwise transfer your personal
                  information to third parties without your consent, except in
                  the following circumstances:
                </p>
                <ul className="mb-6">
                  <li>
                    With service providers who help us operate our business
                  </li>
                  <li>When required by law or to protect our rights</li>
                  <li>In connection with a business transfer or merger</li>
                  <li>With your explicit consent</li>
                </ul>

                <h2 className="text-2xl font-bold mb-4">Data Security</h2>
                <p className="mb-6">
                  We implement appropriate security measures to protect your
                  personal information against unauthorized access, alteration,
                  disclosure, or destruction. However, no method of transmission
                  over the internet is 100% secure.
                </p>

                <h2 className="text-2xl font-bold mb-4">Your Rights</h2>
                <p className="mb-4">You have the right to:</p>
                <ul className="mb-6">
                  <li>Access and update your personal information</li>
                  <li>Request deletion of your personal information</li>
                  <li>Opt out of promotional communications</li>
                  <li>Request a copy of your data</li>
                </ul>

                <h2 className="text-2xl font-bold mb-4">Cookies</h2>
                <p className="mb-6">
                  We use cookies and similar technologies to enhance your
                  browsing experience, analyze site traffic, and personalize
                  content. You can control cookie settings through your browser
                  preferences.
                </p>

                <h2 className="text-2xl font-bold mb-4">
                  Changes to This Policy
                </h2>
                <p className="mb-6">
                  We may update this privacy policy from time to time. We will
                  notify you of any significant changes by posting the new
                  policy on our website and updating the "last updated" date.
                </p>

                <h2 className="text-2xl font-bold mb-4">Contact Us</h2>
                <p className="mb-4">
                  If you have any questions about this privacy policy or our
                  data practices, please contact us at:
                </p>
                <div className="bg-muted p-4 rounded-lg">
                  <p>
                    <strong>Email:</strong> {supportEmail}
                  </p>
                  <p>
                    <strong>Phone:</strong> +880 1234-567890
                  </p>
                  <p>
                    <strong>Address:</strong> {siteName}, Dhaka, Bangladesh
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
