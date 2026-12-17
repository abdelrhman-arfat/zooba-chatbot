import Image from "next/image";
import type { ReactNode } from "react";
import { cx } from "@/utils/cx";

export interface LogoProps {
  size?: number;
  mono?: boolean;
  /** Optional custom image src to override the default geometric mark. */
  src?: string;
  /** Optional custom node to override the default mark completely. */
  customMark?: ReactNode;
  alt?: string;
  className?: string;
}

/**
 * Default application logo handler.
 * Renders a clean, theme-aware geometric mark by default, and supports
 * overriding with a custom `src` image or `customMark` ReactNode.
 */
export function Logo({
  size = 32,
  mono = false,
  src,
  customMark,
  alt = "App Logo",
  className,
}: LogoProps) {
  if (customMark) {
    return <span className={cx("inline-flex shrink-0 items-center justify-center", className)}>{customMark}</span>;
  }

  if (src) {
    return (
      <Image
        src={src}
        alt={alt}
        width={size}
        height={size}
        className={cx("shrink-0 rounded-lg object-contain", className)}
        priority
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={alt}
      style={{ width: size, height: size }}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-xl",
        mono
          ? "bg-background-tertiary-default text-text-primary"
          : "bg-accent-500 text-text-white shadow-xs",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-[58%]"
        aria-hidden
      >
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <path d="M14 17.5h7M17.5 14v7" />
      </svg>
    </span>
  );
}

/**
 * Default Pro/workspace badge mark, delegating to the default Logo handler.
 */
export function ProLogo({
  size = 36,
  className,
  decorative = false,
  src,
}: {
  size?: number;
  className?: string;
  decorative?: boolean;
  priority?: boolean;
  src?: string;
}) {
  return (
    <Logo
      size={size}
      src={src}
      alt={decorative ? "" : "Workspace"}
      className={className}
    />
  );
}
