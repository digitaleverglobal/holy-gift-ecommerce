"use client";

import { useState } from "react";

interface StaticPageCardImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function StaticPageCardImage({
  src,
  alt,
  className = "",
}: StaticPageCardImageProps) {
  const [imageError, setImageError] = useState(false);

  if (imageError) {
    return (
      <div
        className={`bg-gray-200 flex items-center justify-center ${className}`}
      >
        <span className="text-gray-400 text-sm">No image</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setImageError(true)}
    />
  );
}
