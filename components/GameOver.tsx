"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { yen } from "@/lib/format";
import { useSettings } from "@/hooks/useSettings";
import { PERSONA } from "@/lib/personas";
import ProfitChart from "./ProfitChart";
import type { RoundResult, Store, Difficulty } from "@/lib/types";

// 表彰台の段（1位→2位→3位の表示順）
const PODIUM_ORDER = [1, 0, 2];
const MEDAL = ["🥇", "🥈", "🥉", "④"];
// メダルの真鍮/銀/銅
const MEDAL_TONE = [
  "linear-gradient(180deg,#d8b27a,#b08d57 55%,#8a5a2b)", // 金（真鍮）
  "linear-gradient(180deg,#e8e8ec,#b9bcc4 55%,#8b8f98)", // 銀
  "linear-gradient(180deg,#e0a878,#c47a45 55%,#8a4f24)", // 銅
];
// 表彰台の高さ（1位がいちばん高い）
const STEP_H = ["h-24", "h-16", "h-12"];

export default function GameOver({
  stores,
  history,
  difficulty,
  onRestart,
}: {
  stores: Store[];
  history: RoundResult[];
  difficulty: Difficulty;
  onRestart: () => void;
}) {
  const { motionOn, play } = useSettings();
  const [copied, setCopied] = useState(false);

  const sorted = useMemo(
    () => [...stores].sort((a, b) => b.cumulativeProfit - a.cumulativeProfit),
    [stores]
  );
  const winner = sorted[0];
  const player = stores.find((s) => s.kind === "player")!;
  const playerRank = sorted.findIndex((s) => s.id === "player") + 1;
  const playerWon = winner.id === "player";

  // プレイヤーの振り返り
  const stats = useMemo(() => {
    const rounds = history.map((h) => {
      const p = h.perStore.find((r) => r.kind === "player")!;
      const margin = p.grossSales > 0 ? p.profit / p.grossSales : 0;
      return { round: h.round, profit: p.profit, margin };
    });
    const best = rounds.reduce((a, b) => (b.profit > a.profit ? b : a), rounds[0]);
    const worst = rounds.reduce((a, b) => (b.profit < a.profit ? b : a), rounds[0]);
    const avgMargin =
      rounds.reduce((a, b) => a + b.margin, 0) / Math.max(1, rounds.length);
    return { best, worst, avgMargin };
  }, [history]);

  useEffect(() => {
    if (!motionOn) return;
    if (playerWon) {
      play("win");
      const beans = ["#6366f1", "#10b981", "#8a5a2b", "#c98a3b"];
      const fire = (x: number) =>
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { x, y: 0.4 },
          colors: beans,
        });
      fire(0.3);
      const t = setTimeout(() => fire(0.7), 250);
      return () => clearTimeout(t);
    }
    play("lose");
  }, [playerWon, motionOn, play]);

  const share = () => {
    const diffLabel = { easy: "やさしい", normal: "ふつう", hard: "むずかしい" }[
      difficulty
    ];
    const text = [
      `【EC利益バトル】結果（難易度：${diffLabel}）`,
      `${playerRank}位 / 4店　累積利益 ${yen(player.cumulativeProfit)}`,
      `優勝：${winner.name}（${yen(winner.cumulativeProfit)}）`,
      `平均利益率 ${(stats.avgMargin * 100).toFixed(1)}%`,
      `#利益でいちばんになれ`,
    ].join("\n");
    navigator.clipboard?.writeText(text).then(
      () => {
        play("confirm");
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      },
      () => {}
    );
  };

  // 表彰台に並べる上位3店（無ければ詰める）
  const podium = PODIUM_ORDER.map((i) => ({ store: sorted[i], rank: i })).filter(
    (p) => p.store
  );

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-4 py-8">
      {/* ===== 表彰式の大枠（クラフト紙のボード） ===== */}
      <motion.div
        initial={motionOn ? { opacity: 0, y: 16 } : false}
        animate={{ opacity: 1, y: 0 }}
        className="board paper-grain relative overflow-hidden p-5 sm:p-7"
      >
        {/* ヘッダー：表彰式の幕 */}
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-paper-edge bg-paper-edge/60 px-3 py-1 text-[11px] font-bold tracking-wide text-paper-soft">
            🏆 表彰式・全10ラウンド終了
          </div>
          <h1
            className="font-display mt-3 text-3xl font-black sm:text-4xl"
            style={{ color: playerWon ? "var(--brass-deep)" : "var(--paper-ink)" }}
          >
            {playerWon ? "優勝！ こんがり一番店" : `あなたは ${playerRank} 位`}
          </h1>
          <p className="mt-2 text-sm text-paper-soft">
            金メダルは{" "}
            <span className="font-bold" style={{ color: winner.color }}>
              {PERSONA[winner.kind].emoji} {winner.name}
            </span>{" "}
            — 累積利益{" "}
            <span className="tnum font-bold text-profit-ink">
              {yen(winner.cumulativeProfit)}
            </span>
          </p>
        </div>

        {/* ===== 表彰台（木箱3段＋コマ＋メダル） ===== */}
        <div className="mt-6 flex items-end justify-center gap-3 sm:gap-5">
          {podium.map(({ store, rank }) => {
            const isPlayer = store.kind === "player";
            return (
              <motion.div
                key={store.id}
                initial={motionOn ? { opacity: 0, y: 20 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + (2 - rank) * 0.12 }}
                className="flex w-[88px] flex-col items-center sm:w-28"
              >
                {/* メダル */}
                <div
                  className="brass-frame mb-1 flex h-9 w-9 items-center justify-center rounded-full text-lg"
                  style={{ background: MEDAL_TONE[rank], color: "#2b1d0c" }}
                  aria-hidden
                >
                  {MEDAL[rank]}
                </div>
                {/* コマ（店の識別色） */}
                <div
                  className={`relative h-9 w-9 rounded-full ${
                    isPlayer ? "player-frame" : "brass-frame"
                  }`}
                  style={{ background: store.color }}
                  title={store.name}
                >
                  <span className="absolute inset-x-0 top-1 mx-auto block h-2 w-2 rounded-full bg-white/40" />
                </div>
                {/* 店名プレート */}
                <div
                  className={`mt-1.5 max-w-full truncate px-1 text-center text-[11px] font-bold ${
                    isPlayer ? "text-player-strong" : "text-paper-ink"
                  }`}
                >
                  {isPlayer ? "あなた" : store.name}
                </div>
                {/* 木箱の段 */}
                <div
                  className={`mt-1 flex w-full items-start justify-center rounded-t-md border-x-2 border-t-2 border-wood-deep bg-wood ${STEP_H[rank]} pt-1.5`}
                >
                  <span className="font-display text-lg font-black text-paper-edge/80">
                    {rank + 1}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
        {/* 表彰台の床板 */}
        <div className="mx-auto h-1.5 max-w-md rounded-full bg-wood-deep" />
      </motion.div>

      {/* ===== 最終順位リスト ===== */}
      <div className="paper-card paper-grain relative mt-4 p-4 sm:p-5">
        <h2 className="font-display mb-3 text-sm font-black text-paper-ink">
          最終順位
        </h2>
        <div className="flex flex-col gap-2">
          {sorted.map((s, i) => {
            const isPlayer = s.kind === "player";
            return (
              <div
                key={s.id}
                className={`flex items-center gap-3 rounded-card px-3 py-2 ${
                  isPlayer
                    ? "player-frame bg-player/10"
                    : "border border-paper-edge bg-paper-edge/40"
                }`}
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-black"
                  style={
                    i < 3
                      ? { background: MEDAL_TONE[i], color: "#2b1d0c" }
                      : { background: "var(--paper-edge)", color: "var(--paper-soft)" }
                  }
                  aria-hidden
                >
                  {i < 3 ? MEDAL[i] : i + 1}
                </span>
                <span
                  className="inline-block h-3 w-3 shrink-0 rounded-full ring-1 ring-black/10"
                  style={{ background: s.color }}
                  aria-hidden
                />
                <span
                  className={`flex-1 truncate text-sm ${
                    isPlayer
                      ? "font-black text-player-strong"
                      : "font-bold text-paper-ink"
                  }`}
                >
                  {PERSONA[s.kind].emoji} {s.name}
                  {isPlayer && (
                    <span className="ml-1 text-[11px] font-bold text-player-soft">
                      （あなた）
                    </span>
                  )}
                </span>
                <span
                  className={`tnum text-sm font-black ${
                    s.cumulativeProfit >= 0 ? "text-profit-ink" : "text-loss-ink"
                  }`}
                >
                  {yen(s.cumulativeProfit)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ===== 振り返り3指標（伝票・スタンプカード） ===== */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="paper-card paper-grain relative p-4 text-center">
          <div className="text-[11px] font-bold text-paper-soft">
            いちばん儲けたラウンド
          </div>
          <div className="mt-1 flex items-center justify-center gap-2">
            <span className="tag font-display text-base font-black text-brass-deep">
              R{stats.best.round}
            </span>
          </div>
          <div className="tnum mt-1.5 text-sm font-black text-profit-ink">
            {yen(stats.best.profit)}
          </div>
        </div>

        <div className="paper-card paper-grain relative p-4 text-center">
          <div className="text-[11px] font-bold text-paper-soft">
            いちばん損したラウンド
          </div>
          <div className="mt-1 flex items-center justify-center gap-2">
            <span className="tag font-display text-base font-black text-brass-deep">
              R{stats.worst.round}
            </span>
          </div>
          <div className="tnum mt-1.5 text-sm font-black text-loss-ink">
            {yen(stats.worst.profit)}
          </div>
        </div>

        <div className="paper-card paper-grain relative p-4 text-center">
          <div className="text-[11px] font-bold text-paper-soft">平均利益率</div>
          <div
            className={`tnum mt-2 text-2xl font-black ${
              stats.avgMargin >= 0 ? "text-profit-ink" : "text-loss-ink"
            }`}
          >
            {(stats.avgMargin * 100).toFixed(1)}%
          </div>
          <div className="mt-0.5 text-[11px] text-paper-soft">売上に対する利益</div>
        </div>
      </div>

      {/* ===== 推移グラフ ===== */}
      <div className="mt-4">
        <ProfitChart history={history} stores={stores} />
      </div>

      {/* ===== アクション ===== */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <button
          onClick={() => {
            play("click");
            onRestart();
          }}
          className="stamp-btn btn-physical font-display min-h-[48px] flex-1 px-6 py-3.5 text-base font-black"
        >
          もう一回 ▶
        </button>
        <button
          onClick={share}
          aria-live="polite"
          className="wood-btn btn-physical font-display min-h-[48px] px-6 py-3.5 text-base font-bold"
        >
          {copied ? "コピーしました ✓" : "結果をコピー 🧾"}
        </button>
      </div>
    </div>
  );
}
