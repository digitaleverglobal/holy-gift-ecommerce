import { Truck, RotateCcw, Shield, Headphones } from "lucide-react";
import SectionHeader from "./SectionHeader";

// Style variants type
type TrustBadgeStyle =
  | "premium"
  | "floating"
  | "glass"
  | "spotlight"
  | "compact"
  | "wave"
  | "stack"
  | "ribbon";

interface TrustBadgeProps {
  variant?: TrustBadgeStyle;
}

export default function TrustBadge({ variant = "premium" }: TrustBadgeProps) {
  const trustFeatures = [
    {
      icon: Truck,
      title: "FASTEST DELIVERY",
      titleClean: "Fast Delivery",
      description: "Delivery in 24/H",
    },
    {
      icon: RotateCcw,
      title: "24 HOURS RETURN",
      titleClean: "Easy Returns",
      description: "100% money-back guarantee",
    },
    {
      icon: Shield,
      title: "SECURE PAYMENT",
      titleClean: "Secure Payment",
      description: "Your money is safe",
    },
    {
      icon: Headphones,
      title: "SUPPORT 24/7",
      titleClean: "24/7 Support",
      description: "Live contact/message",
    },
  ];

  switch (variant) {
    case "floating":
      return (
        <section className="py-16 bg-gradient-to-b from-muted/50 to-background relative overflow-hidden">
          {/* Decorative background elements */}
          <div className="absolute top-0 left-1/4 w-72 h-72 bg-primary/5 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />

          <div className="container mx-auto px-4 relative z-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trustFeatures.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div key={index} className="group relative">
                    {/* Floating card effect */}
                    <div className="absolute inset-0 bg-primary/10 rounded-lg blur-xl opacity-0 group-hover:opacity-100 transition-all duration-500 scale-95 group-hover:scale-100" />

                    <div className="relative bg-card border border-border rounded-lg p-6 shadow-md hover:shadow-xl transition-all duration-500 hover:-translate-y-2">
                      {/* Icon with animated background */}
                      <div className="relative mb-5 inline-block">
                        <div className="absolute inset-0 bg-primary rounded-lg blur-md opacity-20 group-hover:opacity-40 transition-opacity duration-300" />
                        <div className="relative w-16 h-16 bg-primary rounded-lg flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                          <Icon
                            className="w-8 h-8 text-primary-foreground"
                            strokeWidth={2}
                          />
                        </div>
                      </div>

                      {/* Content */}
                      <h3 className="text-base font-bold text-foreground mb-2 group-hover:text-primary transition-colors duration-300">
                        {feature.titleClean}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {feature.description}
                      </p>

                      {/* Animated underline */}
                      <div className="mt-4 h-1 bg-gradient-to-r from-primary to-primary/50 rounded-full scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      );

    case "glass":
      return (
        <section className="py-12 bg-gradient-to-br from-primary/5 via-background to-primary/5">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {trustFeatures.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={index}
                    className="group relative backdrop-blur-sm bg-card/60 border border-border/50 rounded-lg p-6 hover:bg-card/80 hover:border-primary/30 transition-all duration-300 hover:shadow-lg"
                  >
                    {/* Glassmorphism effect */}
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                    <div className="relative flex flex-col items-center text-center">
                      {/* Icon container with glow */}
                      <div className="relative mb-4">
                        <div className="absolute inset-0 bg-primary/30 rounded-full blur-lg scale-0 group-hover:scale-110 transition-transform duration-500" />
                        <div className="relative w-14 h-14 bg-gradient-to-br from-primary to-primary/80 rounded-full flex items-center justify-center shadow-lg shadow-primary/20">
                          <Icon
                            className="w-7 h-7 text-primary-foreground"
                            strokeWidth={2.5}
                          />
                        </div>
                      </div>

                      <h3 className="text-sm font-bold text-foreground mb-2 uppercase tracking-wider">
                        {feature.titleClean}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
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

    case "spotlight":
      return (
        <section className="py-14 bg-background">
          <div className="container mx-auto px-4">
            <div className="bg-card border border-border rounded-xl shadow-lg overflow-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                {trustFeatures.map((feature, index) => {
                  const Icon = feature.icon;
                  return (
                    <div
                      key={index}
                      className="group relative p-8 border-r last:border-r-0 border-border hover:bg-primary/5 transition-all duration-300"
                    >
                      {/* Spotlight effect */}
                      <div className="absolute inset-0 bg-gradient-to-b from-primary/0 via-primary/5 to-primary/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                      <div className="relative flex flex-col items-center text-center">
                        {/* Icon with pulse animation */}
                        <div className="relative mb-5">
                          <div className="absolute inset-0 bg-primary rounded-lg animate-ping opacity-20" />
                          <div className="relative w-16 h-16 bg-primary rounded-lg flex items-center justify-center shadow-md group-hover:shadow-xl group-hover:shadow-primary/30 transition-all duration-300">
                            <Icon
                              className="w-8 h-8 text-primary-foreground"
                              strokeWidth={2.5}
                            />
                          </div>
                        </div>

                        <h3 className="text-sm font-bold text-foreground mb-2 group-hover:text-primary transition-colors duration-300">
                          {feature.titleClean}
                        </h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {feature.description}
                        </p>

                        {/* Animated indicator */}
                        <div className="mt-4 w-12 h-0.5 bg-primary rounded-full scale-x-0 group-hover:scale-x-100 transition-transform duration-300" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      );

    case "compact":
      return (
        <section className="py-6 bg-card border-y border-border">
          <div className="container mx-auto px-4">
            <div className="flex flex-wrap justify-center items-center gap-x-10 gap-y-5">
              {trustFeatures.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={index}
                    className="group flex items-center gap-3 hover:scale-105 transition-transform duration-200"
                  >
                    {/* Compact icon */}
                    <div className="relative">
                      <div className="absolute inset-0 bg-primary/20 rounded-md blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      <div className="relative w-11 h-11 bg-primary rounded-md flex items-center justify-center shadow-sm group-hover:shadow-md transition-shadow duration-200">
                        <Icon
                          className="w-5 h-5 text-primary-foreground"
                          strokeWidth={2.5}
                        />
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-foreground leading-tight group-hover:text-primary transition-colors duration-200">
                        {feature.titleClean}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-tight">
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

    case "wave":
      return (
        <section className="py-14 bg-muted/30 relative overflow-hidden">
          {/* Wave pattern background */}
          <div className="absolute inset-0 opacity-30">
            <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern
                  id="wave"
                  x="0"
                  y="0"
                  width="100"
                  height="100"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M0 50 Q 25 25, 50 50 T 100 50"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.5"
                    className="text-primary/20"
                  />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#wave)" />
            </svg>
          </div>

          <div className="container mx-auto px-4 relative z-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trustFeatures.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={index}
                    className="group bg-card border border-border rounded-lg p-6 hover:border-primary/50 transition-all duration-300 hover:shadow-xl"
                    style={{
                      animationDelay: `${index * 100}ms`,
                      animation: "fadeInUp 0.6s ease-out forwards",
                    }}
                  >
                    <div className="flex items-start gap-4">
                      {/* Side icon */}
                      <div className="flex-shrink-0 mt-1">
                        <div className="w-12 h-12 bg-gradient-to-br from-primary to-primary/80 rounded-md flex items-center justify-center shadow-md group-hover:shadow-lg group-hover:shadow-primary/30 group-hover:scale-110 transition-all duration-300">
                          <Icon
                            className="w-6 h-6 text-primary-foreground"
                            strokeWidth={2.5}
                          />
                        </div>
                      </div>

                      <div className="flex-1">
                        <h3 className="text-sm font-bold text-foreground mb-1.5 group-hover:text-primary transition-colors duration-300">
                          {feature.titleClean}
                        </h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      );

    case "stack":
      return (
        <section className="py-12 bg-background">
          <div className="container mx-auto px-4">
            <div className="max-w-5xl mx-auto bg-card border border-border rounded-xl shadow-xl p-8 lg:p-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {trustFeatures.map((feature, index) => {
                  const Icon = feature.icon;
                  return (
                    <div
                      key={index}
                      className="group flex items-center gap-5 p-5 bg-muted/30 rounded-lg hover:bg-muted/50 border border-transparent hover:border-primary/20 transition-all duration-300"
                    >
                      {/* Large icon */}
                      <div className="flex-shrink-0">
                        <div className="relative">
                          <div className="absolute inset-0 bg-primary/30 rounded-xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                          <div className="relative w-16 h-16 bg-gradient-to-br from-primary via-primary to-primary/90 rounded-xl flex items-center justify-center shadow-lg">
                            <Icon
                              className="w-8 h-8 text-primary-foreground"
                              strokeWidth={2.5}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex-1">
                        <h3 className="text-base font-bold text-foreground mb-1.5 group-hover:text-primary transition-colors duration-300">
                          {feature.titleClean}
                        </h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">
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

    case "ribbon":
      return (
        <section className="py-10 bg-gradient-to-r from-primary/10 via-background to-primary/10">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {trustFeatures.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={index}
                    className="group relative bg-card border border-border rounded-lg overflow-hidden hover:border-primary/50 transition-all duration-300 hover:shadow-lg"
                  >
                    {/* Ribbon effect */}
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary via-primary/80 to-primary scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left" />

                    <div className="p-6 pt-8">
                      <div className="flex flex-col items-center text-center">
                        {/* Icon with border */}
                        <div className="mb-4 p-1 rounded-lg border-2 border-primary/20 group-hover:border-primary/50 transition-colors duration-300">
                          <div className="w-14 h-14 bg-primary/10 group-hover:bg-primary rounded-md flex items-center justify-center transition-all duration-300">
                            <Icon
                              className="w-7 h-7 text-primary group-hover:text-primary-foreground transition-colors duration-300"
                              strokeWidth={2.5}
                            />
                          </div>
                        </div>

                        <h3 className="text-sm font-bold text-foreground mb-2 uppercase tracking-wide">
                          {feature.titleClean}
                        </h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      );

    case "premium":
    default:
      return (
        <section className="py-16 bg-gradient-to-b from-background via-muted/20 to-background relative overflow-hidden">
          {/* Premium decorative elements */}
          <div className="absolute top-0 left-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-0 w-80 h-80 bg-primary/5 rounded-full blur-3xl" />

          <div className="container mx-auto px-4 relative z-10">
            <SectionHeader
              title=" Why Choose Us"
              subtitle="Our Commitment to You"
              variant="centered"
              alignment="center"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trustFeatures.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div key={index} className="group relative">
                    {/* Premium card with multiple layers */}
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-primary/5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl" />

                    <div className="relative bg-card border border-border rounded-xl p-7 shadow-md hover:shadow-2xl transition-all duration-500 hover:-translate-y-1">
                      {/* Premium icon container */}
                      <div className="relative mb-6 inline-block">
                        <div className="absolute inset-0 bg-primary/20 rounded-xl blur-lg scale-0 group-hover:scale-110 transition-transform duration-500" />
                        <div className="relative">
                          <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary/70 rounded-xl blur-sm" />
                          <div className="relative w-16 h-16 bg-gradient-to-br from-primary via-primary to-primary/90 rounded-xl flex items-center justify-center shadow-lg shadow-primary/30 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500">
                            <Icon
                              className="w-8 h-8 text-primary-foreground"
                              strokeWidth={2.5}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Premium content */}
                      <div className="space-y-2">
                        <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors duration-300">
                          {feature.titleClean}
                        </h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {feature.description}
                        </p>
                      </div>

                      {/* Premium animated line */}
                      <div className="mt-5 h-1 bg-gradient-to-r from-primary via-primary/70 to-transparent rounded-full scale-x-0 group-hover:scale-x-100 transition-transform duration-700 origin-left" />

                      {/* Corner decoration */}
                      <div className="absolute top-3 right-3 w-6 h-6 border-t-2 border-r-2 border-primary/20 rounded-tr-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add keyframes for animation */}
          {/* <style jsx>{`
            @keyframes fadeInUp {
              from {
                opacity: 0;
                transform: translateY(20px);
              }
              to {
                opacity: 1;
                transform: translateY(0);
              }
            }
          `}</style> */}
        </section>
      );
  }
}
