import { Truck, RotateCcw, Shield, Headphones } from "lucide-react";

// Style variants type
type TrustBadgeStyle =
  | "centered"
  | "horizontal"
  | "gradient"
  | "minimal"
  | "modern";

interface TrustBadgeProps {
  variant?: TrustBadgeStyle;
}

export default function TrustBadge({ variant = "modern" }: TrustBadgeProps) {
  const trustFeatures = [
    {
      icon: Truck,
      title: "FASTEST DELIVERY",
      titleClean: "Fast Delivery",
      description: "Delivery in 24/H",
      color: "bg-blue-50 text-blue-600",
      hoverColor: "group-hover:bg-blue-600",
      gradient: "from-blue-500 to-blue-600",
      bgColor: "bg-blue-500",
    },
    {
      icon: RotateCcw,
      title: "24 HOURS RETURN",
      titleClean: "Easy Returns",
      description: "100% money-back guarantee",
      color: "bg-green-50 text-green-600",
      hoverColor: "group-hover:bg-green-600",
      gradient: "from-green-500 to-green-600",
      bgColor: "bg-green-500",
    },
    {
      icon: Shield,
      title: "SECURE PAYMENT",
      titleClean: "Secure Payment",
      description: "Your money is safe",
      color: "bg-purple-50 text-purple-600",
      hoverColor: "group-hover:bg-purple-600",
      gradient: "from-purple-500 to-purple-600",
      bgColor: "bg-purple-500",
    },
    {
      icon: Headphones,
      title: "SUPPORT 24/7",
      titleClean: "24/7 Support",
      description: "Live contact/message",
      color: "bg-orange-50 text-orange-600",
      hoverColor: "group-hover:bg-orange-600",
      gradient: "from-orange-500 to-orange-600",
      bgColor: "bg-orange-500",
    },
  ];

  switch (variant) {
    case "centered":
      return (
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trustFeatures.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={index}
                    className="group flex flex-col items-center text-center p-6 bg-white rounded-xl border border-gray-200 hover:border-primary/30 hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
                  >
                    {/* Icon */}
                    <div
                      className={`w-16 h-16 ${feature.color} rounded-full flex items-center justify-center mb-4 transition-all duration-300 ${feature.hoverColor} group-hover:text-white group-hover:scale-110`}
                    >
                      <Icon className="w-8 h-8" />
                    </div>

                    {/* Content */}
                    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      );

    case "horizontal":
      return (
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trustFeatures.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={index}
                    className="group flex items-center gap-4 p-5 bg-white rounded-lg border border-gray-200 hover:border-primary/40 hover:shadow-md transition-all duration-300"
                  >
                    {/* Icon */}
                    <div className="flex-shrink-0">
                      <div
                        className={`w-14 h-14 ${feature.bgColor} rounded-full flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-300`}
                      >
                        <Icon className="w-7 h-7 text-white" />
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide mb-1">
                        {feature.title}
                      </h3>
                      <p className="text-sm text-gray-600 leading-tight">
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

    case "gradient":
      return (
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trustFeatures.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={index}
                    className="group relative overflow-hidden rounded-xl bg-white p-6 shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 hover:border-transparent"
                  >
                    {/* Background Gradient on Hover */}
                    <div
                      className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}
                    />

                    {/* Content */}
                    <div className="relative flex flex-col items-center text-center">
                      {/* Icon */}
                      <div
                        className={`w-16 h-16 bg-gradient-to-br ${feature.gradient} rounded-2xl flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}
                      >
                        <Icon className="w-8 h-8 text-white" />
                      </div>

                      {/* Text */}
                      <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-2 group-hover:text-primary transition-colors">
                        {feature.title}
                      </h3>
                      <p className="text-sm text-gray-600 leading-relaxed">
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

    case "minimal":
      return (
        <section className="py-12 border-y border-gray-200">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-6">
              {trustFeatures.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={index}
                    className="group flex flex-col items-center text-center gap-3"
                  >
                    {/* Icon */}
                    <div className="relative">
                      <div className="w-12 h-12 border-2 border-primary/20 rounded-full flex items-center justify-center group-hover:border-primary group-hover:bg-primary transition-all duration-300">
                        <Icon className="w-6 h-6 text-primary group-hover:text-white transition-colors duration-300" />
                      </div>
                    </div>

                    {/* Content */}
                    <div>
                      <h3 className="text-sm font-bold text-gray-900 mb-1">
                        {feature.titleClean}
                      </h3>
                      <p className="text-xs text-gray-500">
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

    case "modern":
    default:
      return (
        <section className="py-8">
          <div className="container mx-auto px-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 lg:p-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
                {trustFeatures.map((feature, index) => {
                  const Icon = feature.icon;
                  return (
                    <div key={index} className="flex items-start gap-4 group">
                      {/* Icon */}
                      <div className="flex-shrink-0 mt-1">
                        <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center group-hover:bg-primary transition-all duration-300 group-hover:scale-110">
                          <Icon className="w-6 h-6 text-primary group-hover:text-white transition-colors duration-300" />
                        </div>
                      </div>

                      {/* Content */}
                      <div className="flex-1">
                        <h3 className="text-sm font-bold text-gray-900 mb-1 group-hover:text-primary transition-colors">
                          {feature.titleClean}
                        </h3>
                        <p className="text-xs text-gray-600 leading-relaxed">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      );
  }
}