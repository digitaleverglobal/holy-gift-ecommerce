import { Check, Circle, Clock, Package, Truck, XCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const steps = [
  { status: "pending", label: "অর্ডার গ্রহণ করা হয়েছে", icon: Package },
  { status: "confirmed", label: "কনফার্ম হয়েছে", icon: Check },
  { status: "processing", label: "প্রস্তুত করা হচ্ছে", icon: Clock },
  { status: "in_courier", label: "কুরিয়ারে দেওয়া হয়েছে", icon: Truck },
  { status: "delivered", label: "ডেলিভারি সম্পন্ন", icon: Check },
];

export function OrderTrackingTimeline({
  status,
  language,
}: {
  status: string;
  language: "bn" | "en";
}) {
  const text = (bn: string, en: string) => (language === "bn" ? bn : en);
  const englishLabels: Record<string, string> = {
    pending: "Order Placed",
    confirmed: "Confirmed",
    processing: "Processing",
    in_courier: "In Courier",
    delivered: "Delivered",
  };
  if (["cancelled", "returned", "damaged"].includes(status)) {
    const label =
      status === "cancelled"
        ? text("অর্ডার বাতিল হয়েছে", "Order Cancelled")
        : status === "returned"
          ? text("অর্ডার ফেরত এসেছে", "Order Returned")
          : text("অর্ডার ক্ষতিগ্রস্ত হয়েছে", "Order Damaged");
    return (
      <Card className="mb-6 border-red-200">
        <CardContent className="flex items-center gap-3 p-6 text-red-700">
          <XCircle className="h-8 w-8" />
          <div>
            <h2 className="font-semibold">{label}</h2>
            <p className="text-sm">
              {text(
                "এই অর্ডারের জন্য আর কোনো ডেলিভারি ধাপ নেই।",
                "No further delivery steps are expected for this order.",
              )}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }
  const normalized =
    status === "hand_delivery"
      ? "in_courier"
      : status === "hand_delivery_completed" || status === "completed"
        ? "delivered"
        : status;
  const matchedIndex = steps.findIndex((step) => step.status === normalized);
  if (matchedIndex < 0) {
    return (
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>{text("অর্ডার ট্র্যাকিং", "Order Tracking")}</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-3">
          <Clock className="h-8 w-8 text-blue-600" />
          <div>
            <p className="font-medium capitalize">
              {status.replace(/[_-]/g, " ")}
            </p>
            <p className="text-sm text-muted-foreground">
              {text(
                "আপনার অর্ডারটি বর্তমানে এই ধাপে রয়েছে।",
                "Your order is currently in this stage.",
              )}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }
  const current = matchedIndex;
  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>{text("অর্ডার ট্র্যাকিং", "Order Tracking")}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-5">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const complete = index < current || normalized === "delivered";
            const active = index === current && normalized !== "delivered";
            return (
              <div
                key={step.status}
                className="flex items-center gap-3 sm:flex-col sm:text-center"
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 ${complete ? "border-emerald-500 bg-emerald-500 text-white" : active ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-300 text-gray-400"}`}
                >
                  {complete ? (
                    <Check className="h-5 w-5" />
                  ) : active ? (
                    <Icon className="h-5 w-5" />
                  ) : (
                    <Circle className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium">
                    {language === "bn"
                      ? step.label
                      : englishLabels[step.status]}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {complete
                      ? text("সম্পন্ন", "Completed")
                      : active
                        ? text("বর্তমান ধাপ", "Current")
                        : text("পরবর্তী ধাপ", "Upcoming")}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
