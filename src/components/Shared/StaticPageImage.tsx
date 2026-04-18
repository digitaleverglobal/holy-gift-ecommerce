"use client";

import Image from "next/image";
import { useState } from "react";

interface StaticPageImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
}

export function StaticPageImage({
  src,
  alt,
  width = 640,
  height = 256,
  className = "",
}: StaticPageImageProps) {
  const [imageError, setImageError] = useState(false);

  if (imageError) {
    return null;
  }

  return (
    <Image
      src={src}
      width={width}
      height={height}
      alt={alt}
      className={className}
      onError={() => setImageError(true)}
    />
  );
}
