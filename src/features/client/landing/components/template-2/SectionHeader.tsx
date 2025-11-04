interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  variant?:
    | "default"
    | "centered"
    | "bordered"
    | "badge"
    | "minimal"
    | "gradient"
    | "underline"
    | "split";
  alignment?: "left" | "center" | "right";
}

export default function SectionHeader({
  title,
  subtitle,
  variant = "default",
  alignment = "left",
}: SectionHeaderProps) {
  const alignmentClasses = {
    left: "text-left items-start",
    center: "text-center items-center",
    right: "text-right items-end",
  };

  const alignmentClass = alignmentClasses[alignment];

  switch (variant) {
    case "centered":
      return (
        <div className={`mb-12 flex flex-col ${alignmentClass}`}>
          <div className="inline-block">
            {subtitle && (
              <div className="mb-3 flex items-center justify-center gap-3">
                <div className="h-px w-12 bg-gradient-to-r from-transparent via-primary/50 to-primary" />
                <span className="text-xs font-bold text-primary uppercase tracking-[0.2em]">
                  {subtitle}
                </span>
                <div className="h-px w-12 bg-gradient-to-l from-transparent via-primary/50 to-primary" />
              </div>
            )}
            <h2 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight">
              {title}
            </h2>
            {/* Decorative underline */}
            <div className="mt-4 mx-auto w-20 h-1 bg-gradient-to-r from-primary/50 via-primary to-primary/50 rounded-full" />
          </div>
        </div>
      );

    case "bordered":
      return (
        <div className={`mb-10 flex flex-col ${alignmentClass}`}>
          <div className="inline-block border-l-4 border-primary pl-5 py-2">
            {subtitle && (
              <span className="block text-xs font-semibold text-primary uppercase tracking-widest mb-2">
                {subtitle}
              </span>
            )}
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">
              {title}
            </h2>
          </div>
        </div>
      );

    case "badge":
      return (
        <div className={`mb-12 flex flex-col ${alignmentClass}`}>
          <div className="inline-block">
            {subtitle && (
              <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-primary/10 border border-primary/20 rounded-full mb-4">
                <div className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse" />
                <span className="text-xs font-bold text-primary uppercase tracking-wider">
                  {subtitle}
                </span>
              </div>
            )}
            <h2 className="text-2xl md:text-4xl font-bold text-foreground leading-tight">
              {title}
            </h2>
          </div>
        </div>
      );

    case "minimal":
      return (
        <div className={`mb-10 flex flex-col ${alignmentClass}`}>
          <div className="inline-block space-y-2">
            {subtitle && (
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                {subtitle}
              </p>
            )}
            <h2 className="text-3xl md:text-4xl font-bold text-foreground">
              {title}
            </h2>
          </div>
        </div>
      );

    case "gradient":
      return (
        <div className={`mb-12 flex flex-col ${alignmentClass}`}>
          <div className="inline-block relative">
            {subtitle && (
              <div className="mb-3 flex items-center gap-2">
                <div className="w-2 h-2 bg-primary rounded-full" />
                <span className="text-xs font-bold text-primary uppercase tracking-[0.15em]">
                  {subtitle}
                </span>
              </div>
            )}
            <h2 className="text-3xl md:text-5xl font-extrabold bg-gradient-to-r from-foreground via-foreground/90 to-foreground/70 bg-clip-text text-transparent">
              {title}
            </h2>
            {/* Gradient background effect */}
            <div className="absolute -bottom-2 left-0 right-0 h-1 bg-gradient-to-r from-primary via-primary/60 to-transparent rounded-full" />
          </div>
        </div>
      );

    case "underline":
      return (
        <div className={`mb-10 flex flex-col ${alignmentClass}`}>
          <div className="inline-block">
            {subtitle && (
              <span className="block text-xs font-semibold text-primary uppercase tracking-widest mb-2">
                {subtitle}
              </span>
            )}
            <h2 className="text-2xl md:text-3xl font-bold text-foreground pb-3 border-b-2 border-primary/30">
              {title}
            </h2>
          </div>
        </div>
      );

    case "split":
      return (
        <div
          className={`mb-12 flex flex-col md:flex-row md:items-end md:justify-between gap-4`}
        >
          <div className="flex-1">
            {subtitle && (
              <span className="block text-xs font-semibold text-primary uppercase tracking-widest mb-2">
                {subtitle}
              </span>
            )}
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">
              {title}
            </h2>
          </div>
          {/* Optional: Add action button or link here */}
          <div className="shrink-0">
            <div className="h-px w-20 bg-gradient-to-r from-primary to-transparent" />
          </div>
        </div>
      );

    case "default":
    default:
      return (
        <div className={`mb-12 flex flex-col ${alignmentClass}`}>
          <div className="inline-block">
            {subtitle && (
              <div className="flex items-center gap-2 mb-2">
                <div className="h-px w-8 bg-gradient-to-r from-transparent to-primary" />
                <span className="text-xs font-semibold text-primary uppercase tracking-widest">
                  {subtitle}
                </span>
                <div className="h-px w-8 bg-gradient-to-l from-transparent to-primary" />
              </div>
            )}
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">
              {title}
            </h2>
          </div>
        </div>
      );
  }
}
