"use client";

import { ImageOffIcon } from "lucide-react";
import Image, { type ImageProps } from "next/image";
import { useEffect, useState } from "react";

import type { SafeImageProps } from "@/types/ui";
export type { SafeImageProps };

const isSvg = (src: string) =>
  /\.svg($|\?)/i.test(src) || src.includes("simpleicons.org");

export function SafeImage({
  src,
  alt,
  className,
  fallbackClassName,
  fill,
  width,
  height,
  unoptimized,
  ...props
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  // Reset when the src changes (e.g. gallery switching)
  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center  justify-center bg-neutral-100 text-neutral-400 dark:bg-neutral-800 ${
          fill ? "absolute inset-0" : ""
        } ${fallbackClassName ?? className ?? ""}`}
        style={fill ? undefined : { width, height }}
      >
        <ImageOffIcon />
      </div>
    );
  }

  return (
    <Image
      {...props}
      // src={"https://placehold.co"}
      src={src}
      alt={alt}
      fill={fill}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      className={className}
      unoptimized={unoptimized ?? isSvg(src)}
      onError={() => setFailed(true)}
    />
  );
}
