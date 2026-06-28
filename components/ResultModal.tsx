"use client";

import { useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { yen, signedYen } from "@/lib/format";
import { useSettings } from "@/hooks/useSettings";
import { PERSONA } from "@/lib/personas";
import Showdown from "./Showdown";
import type { RoundResult, StoreRoundResult } from "@/lib/types";

interface PLRow {
  label: string;
  value: number;
  kind: "sales" | "cost";
}

function PLBreakdown({ r, animate }: { r: StoreRoundResult; animate: boolean }) {
  const rows: PLRow[] = [
    { label: "売上", value: r.grossSales, kind: "sales" },
    { label: "− クーポン値引", value: -r.couponDiscount, kind: "cost" },
    { label: "− 原価", value: -r.cogs, kind: "cost" },
    { label: "− 広告費", value: -r.adCost, kind: "cost" },
    { label: "− 配送費", value: -r.shipCost, kind: "cost" },
    { label: "− 返品処理費", value: -r.returnCost, kind: "cost" },
    { label: "− 在庫保管費", value: -r.storageCost, kind: "cost" },
  ];
  const max = Math.max(r.grossSales, 1);

  return (
    <div className="flex flex-col gap-1.5">
      {rows.map((row, i) => (
        <motion.div
          key={row.label}
          initial={animate ? { opacity: 0, x: -10 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: animate ? 0.07 * i : 0, duration: 0.25 }}
          className="flex items-center gap-2"
        >
          <span className="w-28 shrink-0 text-xs text-paper-ink">{row.label}</span>
          <div className="relative h-5 flex-1 overflow-hidden rounded-md bg-black/[0.06]">
            <motion.div
              initial={animate ? { width: 0 } : false}
              animate={{ width: `${(Math.abs(row.value) / max) * 100}%` }}
              transition={{ delay: animate ? 0.07 * i + 0.05 : 0, duration: 0.35 }}
              className="absolute inset-y-0 left-0 rounded-md"
              style={{
                background: row.kind === "sales" ? "var(--brass)" : "var(--loss)",
                opacity: row.kind === "sales" ? 0.85 : 0.6,
              }}
            />
          </div>
          <span className="tnum w-24 shrink-0 text-right text-xs text-paper-ink">
            {signedYen(row.value)}
          </span>
        </motion.div>
      ))}

      <div className="mt-1.5 flex items-center justify-between rounded-xl border-2 border-paper-edge bg-white/50 px-3 py-2">
        <span className="font-display text-sm font-bold text-paper-ink">＝ 利益</span>
        <span
          className="tnum text-xl font-black"
          style={{ color: r.profit >= 0 ? "var(--profit-ink)" : "var(--loss-ink)" }}
        >
          {signedYen(r.profit)}
        </span>
      </div>
    </div>
  );
}

export default function ResultModal({
  result,
  onNext,
  isLastRound,
  combo = 0,
}: {
  result: RoundResult;
  onNext: () => void;
  isLastRound: boolean;
  combo?: number;
}) {
  const { motionOn, play } = useSettings();
  const player = result.perStore.find((r) => r.kind === "player")!;

  // Esc で次のラウンドへ（モーダルを閉じる）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNext]);

  const rankChange = useMemo(() => {
    const after = [...result.perStore].sort(
      (a, b) => b.cumulativeProfit - a.cumulativeProfit
    );
    const before = [...result.perStore].sort(
      (a, b) =>
        b.cumulativeProfit - b.profit - (a.cumulativeProfit - a.profit)
    );
    const beforeRank = new Map(before.map((r, i) => [r.storeId, i + 1]));
    return { afterOrder: after, beforeRank };
  }, [result]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-wood-deep/75 p-3 sm:items-center sm:p-6"
      >
        <motion.div
          initial={motionOn ? { y: -28, opacity: 0 } : false}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 240, damping: 22 }}
          className="board paper-grain my-auto w-full max-w-2xl p-5 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`ラウンド${result.round}の結果`}
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-lg font-black text-paper-ink">
              ラウンド {result.round} の結果
            </h3>
            <span
              className="tnum rounded-full px-3 py-1 text-sm font-bold"
              style={{
                background: player.profit >= 0 ? "rgba(16,185,129,.15)" : "rgba(251,113,133,.18)",
                color: player.profit >= 0 ? "var(--profit-ink)" : "var(--loss-ink)",
              }}
            >
              あなたの利益 {signedYen(player.profit)}
            </span>
          </div>

          <div className="mb-5">
            <h4 className="font-display mb-2 text-xs font-bold tracking-wide text-paper-soft">
              あなたの損益（P/L）
            </h4>
            <PLBreakdown r={player} animate={motionOn} />
          </div>

          {/* 目玉：二山対決 */}
          <Showdown result={result} combo={combo} />

          {/* 累積順位の変動 */}
          <div className="my-4">
            <h4 className="font-display mb-2 text-xs font-bold tracking-wide text-paper-soft">
              累積利益の順位
            </h4>
            <div className="flex flex-col gap-1">
              {rankChange.afterOrder.map((r, i) => {
                const before = rankChange.beforeRank.get(r.storeId)!;
                const after = i + 1;
                const up = after < before;
                const down = after > before;
                return (
                  <div key={r.storeId} className="flex items-center gap-2 text-sm">
                    <span className="tnum w-4 text-center font-bold text-paper-soft">
                      {after}
                    </span>
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ background: r.color }}
                    />
                    <span
                      className={`flex-1 ${
                        r.kind === "player"
                          ? "font-bold text-player-strong"
                          : "text-paper-ink"
                      }`}
                    >
                      {r.storeName}
                    </span>
                    <span
                      className="tnum text-xs"
                      style={{
                        color: r.cumulativeProfit >= 0 ? "var(--profit-ink)" : "var(--loss-ink)",
                      }}
                    >
                      {yen(r.cumulativeProfit)}
                    </span>
                    <span className="w-5 text-center">
                      {up && <span className="text-profit-ink">▲</span>}
                      {down && <span className="text-loss-ink">▼</span>}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ライバルの動き */}
          <div className="mb-5">
            <h4 className="font-display mb-2 text-xs font-bold tracking-wide text-paper-soft">
              🤖 ライバルの動き
            </h4>
            <ul className="flex flex-col gap-1">
              {result.rivalMoves.map((m, i) => {
                const r = result.perStore.find((x) => x.storeName === m.storeName);
                const emoji = r ? PERSONA[r.kind].emoji : "•";
                return (
                  <li key={i} className="flex items-center gap-2 text-xs text-paper-ink">
                    <span aria-hidden>{emoji}</span>
                    <span className="font-bold">{m.storeName}</span>
                    <span className="text-paper-soft">：{m.text}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <button
            onClick={() => {
              play("tick");
              onNext();
            }}
            autoFocus
            className="stamp-btn btn-physical w-full px-6 py-3.5 text-base font-black"
          >
            <span className="font-display">
              {isLastRound ? "最終結果を見る 🏁" : "次のラウンドへ ▶"}
            </span>
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
