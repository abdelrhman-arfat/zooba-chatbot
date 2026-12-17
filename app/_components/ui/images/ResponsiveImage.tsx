"use client";

import { ImageOffIcon } from "lucide-react";
import { getImageProps, type ImageProps } from "next/image";
import { useState } from "react";
import { SafeImage } from "./SafeImage";

import type { ResponsiveSource, ResponsiveImageProps } from "@/types/ui";
export type { ResponsiveSource, ResponsiveImageProps };

export function ResponsiveImage({
  sources,
  src,
  width,
  height,
  alt,
  className,
  fallbackClassName,
  unoptimized,
  ...rest
}: ResponsiveImageProps) {
  const [failedRatio, setFailedRatio] = useState<number | null>(null);

  // Single src -> reuse SafeImage
  if (!sources?.length) {
    return (
      <SafeImage
        {...rest}
        src={src}
        alt={alt}
        width={width ?? 1920}
        height={height ?? 1080}
        className={className}
        fallbackClassName={fallbackClassName}
        unoptimized={unoptimized}
      />
    );
  }

  // Smallest screen first: the browser takes the first matching <source>
  const sorted = [...sources].sort(
    (a, b) => (a.maxWidth ?? Infinity) - (b.maxWidth ?? Infinity),
  );
  const fallbackSource = sorted[sorted.length - 1];

  const build = (s: ResponsiveSource) =>
    getImageProps({
      ...rest,
      alt,
      src: s.src,
      width: s.width,
      height: s.height,
      unoptimized,
    }).props;

  const handleError = () => {
    const active =
      sorted.find(
        (s) =>
          s.maxWidth !== undefined &&
          window.matchMedia(`(max-width: ${s.maxWidth}px)`).matches,
      ) ?? fallbackSource;
    setFailedRatio(active.width / active.height);
  };

  if (failedRatio) {
    return (
      <div
        role="img"
        aria-label={alt}
        style={{ aspectRatio: failedRatio }}
        className={`flex w-full max-h-[350px] items-center justify-center bg-neutral-100 text-neutral-400 dark:bg-neutral-800 ${
          fallbackClassName ?? className ?? ""
        }`}
      >
        <ImageOffIcon />
      </div>
    );
  }

  const { srcSet: fallbackSrcSet, ...imgProps } = build(fallbackSource);

  return (
    <picture>
      {sorted
        .filter((s) => s.maxWidth !== undefined)
        .map((s) => {
          const p = build(s);
          return (
            <source
              key={`${s.src}-${s.maxWidth}`}
              media={`(max-width: ${s.maxWidth}px)`}
              // srcSet={p.srcSet ?? p.src}
              srcSet={"https://placehold.co"}
              sizes={p.sizes}
              width={s.width}
              height={s.height}
            />
          );
        })}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        {...imgProps}
        srcSet={fallbackSrcSet}
        // srcSet={"https://placehold.co"}
        alt={alt}
        className={className}
        onError={handleError}
      />
    </picture>
  );
}
