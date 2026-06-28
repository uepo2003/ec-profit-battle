"use client";

import { yen } from "@/lib/format";
import { PERSONA } from "@/lib/personas";
import type { Store } from "@/lib/types";

export default function Leaderboard({ sorted }: { sorted: Store[] }) {
  const maxAbs = Math.max(1, ...sorted.map((s) => Math.abs(s.cumulativeProfit)));
  return (
    <section className="paper-card paper-grain relative overflow-hidden p-4">
      {/* 暖簾風アクセント */}
      <div className="mb-3 flex items-center justify-between border-b border-dashed border-paper-edge pb-2">
        <h2 className="font-display flex items-center gap-1.5 text-sm font-bold text-paper-ink">
          <span aria-hidden>🏅</span>
          累積利益ランキング
        </h2>
        <span className="brass-plate font-display rounded px-2 py-0.5 text-[10px] font-bold tracking-wide">
          番付
        </span>
      </div>

      <ol className="flex flex-col gap-2">
        {sorted.map((s, i) => {
          const w = (Math.abs(s.cumulativeProfit) / maxAbs) * 100;
          const pos = s.cumulativeProfit >= 0;
          const isPlayer = s.kind === "player";
          const isTop = i === 0;
          const persona = PERSONA[s.kind];
          return (
            <li
              key={s.id}
              className={`relative flex items-center gap-2 rounded-xl px-2 py-1.5 ${
                isPlayer
                  ? "player-frame bg-paper"
                  : isTop
                    ? "brass-frame bg-paper"
                    : "bg-paper-edge/40"
              }`}
            >
              {/* 順位（1位は真鍮プレート＋冠） */}
              <span
                className={`tnum font-display flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  isTop
                    ? "brass-plate"
                    : "border border-paper-edge bg-paper text-paper-soft"
                }`}
                aria-label={`${i + 1}位`}
              >
                {isTop ? <span aria-hidden>👑</span> : i + 1}
              </span>

              {/* 識別ドット */}
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-paper-edge"
                style={{ background: s.color }}
                aria-hidden
              />

              {/* 名前＋異名 */}
              <span className="flex min-w-0 flex-col leading-tight">
                <span
                  className={`truncate text-xs ${
                    isPlayer
                      ? "font-bold text-player-strong"
                      : "font-medium text-paper-ink"
                  }`}
                >
                  <span aria-hidden className="mr-0.5">
                    {persona.emoji}
                  </span>
                  {s.name}
                </span>
                <span className="truncate text-[10px] text-paper-soft">
                  {persona.alias}
                </span>
              </span>

              {/* 横バー（profit/lossの幅） */}
              <div
                className="relative ml-auto hidden h-2.5 w-20 overflow-hidden rounded-full bg-paper-edge sm:block"
                role="presentation"
              >
                <div
                  className={`absolute inset-y-0 left-0 rounded-full ${
                    pos ? "bg-profit" : "bg-loss"
                  }`}
                  style={{ width: `${Math.max(3, w)}%` }}
                />
              </div>

              {/* 累積利益 */}
              <span
                className={`tnum w-20 shrink-0 text-right text-xs font-bold ${
                  pos ? "text-profit-ink" : "text-loss-ink"
                }`}
              >
                {yen(s.cumulativeProfit)}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
