import { Truck, RotateCcw, Shield, Headphones } from "lucide-react";

export default function TrustBadge() {
  const trustFeatures = [
    {
      icon: Truck,
      title: "FASTED DELIVERY",
      description: "Delivery in 24/H",
    },
    {
      icon: RotateCcw,
      title: "24 HOURS RETURN",
      description: "100% money-back guarantee",
    },
    {
      icon: Shield,
      title: "SECURE PAYMENT",
      description: "Your money is safe",
    },
    {
      icon: Headphones,
      title: "SUPPORT 24/7",
      description: "Live contact/message",
    },
  ];

  return (
    <section className="py-12">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {trustFeatures.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={index}
                className="flex items-center space-x-4 p-6 bg-gradient-to-tl from-amber-300/40 to-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200"
              >
                {/* Icon */}
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                    <Icon className="w-6 h-6 text-gray-700" />
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {feature.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
