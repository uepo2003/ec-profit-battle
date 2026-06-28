"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { Stack, coinsFor } from "./CoinStack";
import { useSettings } from "@/hooks/useSettings";
import { yen } from "@/lib/format";
import type { RoundResult, StoreRoundResult } from "@/lib/types";

type Mode = "sales" | "profit";

function Column({
  r,
  mode,
  salesMax,
  profitMax,
  isProfitTop,
  drop,
}: {
  r: StoreRoundResult;
  mode: Mode;
  salesMax: number;
  profitMax: number;
  isProfitTop: boolean;
  drop: boolean;
}) {
  const isSales = mode === "sales";
  const value = isSales ? r.grossSales : r.profit;
  const coins = isSales
    ? coinsFor(r.grossSales, salesMax)
    : coinsFor(r.profit, profitMax);
  const color = isSales
    ? "var(--brass)"
    : r.profit < 0
    ? "var(--loss)"
    : r.kind === "player"
    ? "var(--player)"
    : "var(--profit)";

  return (
    <div className="flex w-[64px] shrink-0 flex-col items-center sm:w-20">
      <Stack
        key={mode + r.storeId}
        coins={coins}
        color={color}
        drop={drop}
        negative={!isSales && r.profit < 0}
      />
      <div
        className={`mt-1 flex items-center gap-1 rounded-full px-1.5 py-0.5 text-center ${
          !isSales && isProfitTop ? "brass-plate" : ""
        }`}
      >
        <span
          className="inline-block h-2 w-2 rounded-full"
          style={{ background: r.color }}
        />
        <span
          className={`max-w-[52px] truncate text-[10px] font-bold ${
            r.kind === "player" ? "text-player-strong" : "text-paper-ink"
          }`}
        >
          {r.storeName}
        </span>
      </div>
      <span
        className="tnum text-[11px] font-bold"
        style={{
          color: isSales
            ? "var(--paper-ink)"
            : value >= 0
            ? "var(--profit-ink)"
            : "var(--loss-ink)",
        }}
      >
        {yen(value)}
      </span>
    </div>
  );
}

function Columns({
  columns,
  mode,
  salesMax,
  profitMax,
  profitTopId,
  drop,
}: {
  columns: StoreRoundResult[];
  mode: Mode;
  salesMax: number;
  profitMax: number;
  profitTopId: string;
  drop: boolean;
}) {
  return (
    <div className="flex items-end justify-center gap-1.5 overflow-x-auto pt-2 sm:gap-3">
      {columns.map((r) => (
        <Column
          key={r.storeId}
          r={r}
          mode={mode}
          salesMax={salesMax}
          profitMax={profitMax}
          isProfitTop={r.storeId === profitTopId}
          drop={drop}
        />
      ))}
    </div>
  );
}

export default function Showdown({
  result,
  combo = 0,
}: {
  result: RoundResult;
  combo?: number;
}) {
  const { motionOn, play } = useSettings();
  const stores = result.perStore;

  const salesMax = useMemo(
    () => Math.max(1, ...stores.map((s) => s.grossSales)),
    [stores]
  );
  const profitMax = useMemo(
    () => Math.max(1, ...stores.map((s) => s.profit)),
    [stores]
  );

  const salesTopId = result.salesRanking[0];
  const profitTopId = result.profitRanking[0];
  const diverged = salesTopId !== profitTopId;
  const playerProfitTop = profitTopId === "player";
  const comboWin = playerProfitTop && combo >= 2;

  const columns = useMemo(() => {
    const player = stores.find((s) => s.kind === "player")!;
    const rest = stores.filter((s) => s.kind !== "player");
    return [player, ...rest];
  }, [stores]);

  // 段階: 0=売上の山, 1=溜めの間, 2=利益の山, 3=判定
  const [step, setStep] = useState(motionOn ? 0 : 3);

  useEffect(() => {
    if (!motionOn) return;
    play("cash");
    const t1 = setTimeout(() => setStep(1), 1500);
    const t2 = setTimeout(() => {
      setStep(2);
      play("tick");
    }, 2200);
    const t3 = setTimeout(() => setStep(3), 3200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [motionOn, play]);

  useEffect(() => {
    if (step < 3) return;
    if (playerProfitTop && motionOn) {
      confetti({
        particleCount: Math.min(160, 80 + combo * 20),
        spread: 70,
        origin: { y: 0.35 },
        colors: ["#6366f1", "#10b981", "#8a5a2b", "#c98a3b"],
      });
      play(comboWin ? "win" : "cash");
    }
  }, [step, playerProfitTop, motionOn, play, combo, comboWin]);

  const skip = useCallback(() => setStep(3), []);

  const mode: Mode = step >= 2 ? "profit" : "sales";
  const showPause = step === 1;
  const showVerdict = step >= 3;
  const salesLeader = stores.find((s) => s.storeId === salesTopId)!;
  const shaved = salesLeader.grossSales - salesLeader.profit;

  return (
    <div className="relative rounded-2xl border border-paper-edge bg-white/40 p-3">
      <div className="mb-1 flex items-center justify-between">
        <h4 className="font-display text-sm font-bold text-paper-ink">
          ⚖️ 二山対決{motionOn ? `：${mode === "sales" ? "売上の山" : "そして…利益の山"}` : ""}
        </h4>
        {motionOn && step < 3 && (
          <button
            type="button"
            onClick={skip}
            className="rounded-full border border-paper-edge px-2 py-0.5 text-[10px] font-bold text-paper-soft hover:bg-white/60"
          >
            早送り ››
          </button>
        )}
      </div>

      {motionOn ? (
        // アニメ版：1組の山が売上→利益へ変化
        <Columns
          columns={columns}
          mode={mode}
          salesMax={salesMax}
          profitMax={profitMax}
          profitTopId={profitTopId}
          drop
        />
      ) : (
        // CALM/reduced-motion：売上の山と利益の山を横並びで静的に対比表示
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-black/[0.03] p-2">
            <div className="mb-1 text-center text-[11px] font-bold text-paper-soft">
              売上の山
            </div>
            <Columns
              columns={columns}
              mode="sales"
              salesMax={salesMax}
              profitMax={profitMax}
              profitTopId={profitTopId}
              drop={false}
            />
          </div>
          <div className="rounded-xl bg-black/[0.03] p-2">
            <div className="mb-1 text-center text-[11px] font-bold text-paper-soft">
              利益の山（こっちが勝負）
            </div>
            <Columns
              columns={columns}
              mode="profit"
              salesMax={salesMax}
              profitMax={profitMax}
              profitTopId={profitTopId}
              drop={false}
            />
          </div>
        </div>
      )}

      {/* 溜めの間 */}
      <AnimatePresence>
        {showPause && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 z-10 grid place-items-center"
          >
            <span className="font-display rounded-xl bg-paper-ink/85 px-4 py-2 text-lg font-bold text-paper">
              でも、儲けたのは——
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 判定スタンプ＋付箋 */}
      <AnimatePresence>
        {showVerdict && (
          <motion.div
            initial={motionOn ? { scale: 1.4, rotate: -8, opacity: 0 } : false}
            animate={{ scale: 1, rotate: -3, opacity: 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 14 }}
            className="mt-3 flex flex-col items-center gap-2"
          >
            <span
              className="ink-stamp text-base"
              style={{ color: diverged ? "var(--loss-ink)" : "var(--brass-deep)" }}
            >
              {diverged ? "売れた ≠ 儲けた" : "完全制覇 ◎"}
            </span>
            {comboWin && (
              <span className="brass-plate rounded-full px-3 py-1 text-sm font-black">
                🔥 {combo}連勝！止まらない
              </span>
            )}
            <p className="sticky-note max-w-md -rotate-1 px-3 py-2 text-center text-xs font-bold">
              💡 {result.insight}
            </p>
            {diverged && (
              <p className="text-[11px] text-paper-soft">
                売上1位「{salesLeader.storeName}」は、原価・広告・返品などで{" "}
                <span className="tnum font-bold text-loss-ink">{yen(shaved)}</span>{" "}
                が削られました。
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* スクリーンリーダー向けの結論（演出を見ないユーザーにも等価に届ける） */}
      {showVerdict && (
        <p role="status" className="sr-only">
          {diverged
            ? `売上1位は${salesLeader.storeName}ですが、利益1位は別の店です。`
            : "売上も利益も同じ店が1位でした。"}
          {result.insight}
        </p>
      )}
    </div>
  );
}
