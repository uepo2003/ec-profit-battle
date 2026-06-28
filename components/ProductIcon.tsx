"use client";

import type { SkuId } from "@/lib/types";

/** 商品のラインアートSVG（クラフト紙に手描き風） */
export default function ProductIcon({
  skuId,
  size = 40,
}: {
  skuId: SkuId;
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 48 48",
    fill: "none",
    stroke: "var(--brass-deep)",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  if (skuId === "beans") {
    return (
      <svg {...common} aria-hidden="true">
        <ellipse cx="18" cy="22" rx="8" ry="11" transform="rotate(-25 18 22)" />
        <path d="M18 13c-3 4-3 14 0 18" transform="rotate(-25 18 22)" />
        <ellipse cx="30" cy="28" rx="8" ry="11" transform="rotate(20 30 28)" />
        <path d="M30 19c-3 4-3 14 0 18" transform="rotate(20 30 28)" />
      </svg>
    );
  }
  if (skuId === "tumbler") {
    return (
      <svg {...common} aria-hidden="true">
        <path d="M16 10h16l-2 30H18z" />
        <path d="M16 16h16" />
        <path d="M20 22v8" />
      </svg>
    );
  }
  // grinder
  return (
    <svg {...common} aria-hidden="true">
      <rect x="14" y="20" width="20" height="18" rx="2" />
      <path d="M18 20v-6h12v6" />
      <circle cx="24" cy="13" r="3" />
      <path d="M24 10V6" />
      <path d="M18 30h12" />
    </svg>
  );
}
