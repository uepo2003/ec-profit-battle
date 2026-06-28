"use client";

import { motion } from "framer-motion";

/** value を coin 枚数に変換（max が一番高い山＝cap 枚になる） */
export function coinsFor(value: number, max: number, cap = 14): number {
  if (value <= 0 || max <= 0) return 0;
  return Math.max(1, Math.min(cap, Math.round((value / max) * cap)));
}

const COIN_H = 9; // 1枚の高さ(px)
const OVERLAP = 3; // 重なり
const STEP = COIN_H - OVERLAP;

export function Stack({
  coins,
  color,
  ghost = false,
  drop = false,
  cap = 14,
  width = 56,
  negative = false,
}: {
  coins: number;
  color: string;
  ghost?: boolean;
  drop?: boolean;
  cap?: number;
  width?: number;
  negative?: boolean;
}) {
  const height = cap * STEP + COIN_H;
  return (
    <div
      className="relative mx-auto"
      style={{ width, height }}
      aria-hidden="true"
    >
      {/* 台座 */}
      <div
        className="absolute left-1/2 -translate-x-1/2 rounded-full"
        style={{
          bottom: 0,
          width: width + 8,
          height: 6,
          background: "rgba(43,33,26,.18)",
          filter: "blur(1px)",
        }}
      />
      {negative && coins === 0 && (
        <div
          className="absolute left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-[10px] font-bold"
          style={{
            bottom: 2,
            background: "var(--loss)",
            color: "#fff",
            whiteSpace: "nowrap",
          }}
        >
          赤字
        </div>
      )}
      {Array.from({ length: coins }).map((_, i) => {
        const bottom = 3 + i * STEP;
        return (
          <motion.div
            key={i}
            initial={drop ? { y: -(height + 40) - i * 6, opacity: 0 } : false}
            animate={{ y: 0, opacity: 1 }}
            transition={
              drop
                ? {
                    type: "spring",
                    stiffness: 700,
                    damping: 18,
                    delay: i * 0.045,
                  }
                : { duration: 0 }
            }
            className="absolute left-1/2"
            style={{
              bottom,
              width,
              height: COIN_H,
              marginLeft: -width / 2,
              borderRadius: 999,
              background: ghost
                ? "transparent"
                : `linear-gradient(180deg, ${color} 0%, ${color} 55%, rgba(0,0,0,.18) 100%)`,
              border: ghost ? `1.5px dashed ${color}` : "1px solid rgba(0,0,0,.22)",
              opacity: ghost ? 0.5 : 1,
              boxShadow: ghost
                ? "none"
                : "inset 0 1px 0 rgba(255,255,255,.45), 0 1px 1px rgba(0,0,0,.25)",
            }}
          />
        );
      })}
    </div>
  );
}
