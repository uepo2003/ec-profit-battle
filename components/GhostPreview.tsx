"use client";

import { Stack, coinsFor } from "./CoinStack";
import { useSettings } from "@/hooks/useSettings";
import { yen } from "@/lib/format";
import type { Projection } from "@/lib/sim";
import type { UnlockState } from "@/lib/types";

export default function GhostPreview({
  projection,
  unlocks,
}: {
  projection: Projection;
  unlocks: UnlockState;
}) {
  const { motionOn } = useSettings();
  const { grossSales, profit } = projection;
  const refMax = Math.max(grossSales, 1);
  const profitInk = profit >= 0 ? "var(--profit-ink)" : "var(--loss-ink)";
  const profitGauge = profit >= 0 ? "var(--profit)" : "var(--loss)";

  return (
    <div className="paper-card paper-grain relative p-3">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-display text-sm font-bold text-paper-ink">
          🔮 確定すると、こうなる予想
        </h3>
        <span className="text-[10px] text-paper-soft">
          予測（ライバルが動くと変わります）
        </span>
      </div>

      {/* スクリーンリーダー向け要約（数字スパムを避けて1本だけ読み上げ） */}
      <p className="sr-only" aria-live="polite">
        予測売上 {yen(grossSales)}、予測利益 {yen(profit)}。
      </p>

      {motionOn ? (
        <div className="flex items-end justify-center gap-8 pt-1">
          <div className="text-center">
            <Stack
              coins={coinsFor(grossSales, refMax)}
              color="var(--brass)"
              ghost
            />
            <div className="mt-1 text-[11px] font-bold text-paper-soft">売上の山</div>
            <div className="tnum text-sm font-bold text-paper-ink">
              {yen(grossSales)}
            </div>
          </div>

          <div className="self-center text-xl text-paper-soft" aria-hidden>
            ›
          </div>

          <div className="text-center">
            <Stack
              coins={coinsFor(profit, refMax)}
              color={profitGauge}
              ghost
              negative={profit < 0}
            />
            <div className="mt-1 text-[11px] font-bold text-paper-soft">利益の山</div>
            <div className="tnum text-sm font-bold" style={{ color: profitInk }}>
              {yen(profit)}
            </div>
          </div>
        </div>
      ) : (
        // CALM / reduced-motion：数値バッジに退避
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-paper-edge bg-white/40 p-2 text-center">
            <div className="text-[11px] text-paper-soft">予測売上</div>
            <div className="tnum text-base font-bold text-paper-ink">
              {yen(grossSales)}
            </div>
          </div>
          <div className="rounded-xl border border-paper-edge bg-white/40 p-2 text-center">
            <div className="text-[11px] text-paper-soft">予測利益</div>
            <div className="tnum text-base font-bold" style={{ color: profitInk }}>
              {yen(profit)}
            </div>
          </div>
        </div>
      )}

      <p className="mt-2 text-center text-[10px] leading-snug text-paper-soft">
        広告やクーポンを盛ると<strong className="text-paper-ink">売上の山</strong>は伸びても
        <strong style={{ color: "var(--profit-ink)" }}>利益の山</strong>は痩せます。
      </p>

      {!unlocks.buy && (
        <p className="mt-1 text-center text-[10px] text-paper-soft">
          📦 仕入れは店長が自動補充中（この予測にも含まれています）。
        </p>
      )}
    </div>
  );
}
