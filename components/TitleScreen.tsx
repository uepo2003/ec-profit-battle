"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import HowToPlay from "./HowToPlay";
import type { Difficulty } from "@/lib/types";
import { useSettings } from "@/hooks/useSettings";
import { PERSONA } from "@/lib/personas";

const DIFF: { id: Difficulty; label: string; desc: string }[] = [
  { id: "easy", label: "やさしい", desc: "ライバルは控えめ" },
  { id: "normal", label: "ふつう", desc: "標準のバランス" },
  { id: "hard", label: "むずかしい", desc: "堅実派が手強い" },
];

// ライバル紹介ロスター。PERSONA から異名・作戦を引く。
const RIVALS: { kind: "discounter" | "adBooster" | "steady"; dot: string }[] = [
  { kind: "discounter", dot: "bg-rival-discounter" },
  { kind: "adBooster", dot: "bg-rival-ad" },
  { kind: "steady", dot: "bg-rival-steady" },
];

export default function TitleScreen({
  onStart,
  highScore,
}: {
  onStart: (difficulty: Difficulty, allFromStart: boolean) => void;
  highScore: number | null;
}) {
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [showHow, setShowHow] = useState(false);
  const { motionOn, play } = useSettings();

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-4 py-10 sm:px-5">
      {/* ボードゲームの箱の蓋 */}
      <motion.div
        initial={motionOn ? { opacity: 0, y: 16 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="board paper-grain relative w-full max-w-md overflow-hidden p-6 text-center sm:p-8"
      >
        {/* 上部の手書き帯 */}
        <div className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-paper-edge bg-paper-edge/40 px-3 py-1 text-[11px] font-bold text-paper-soft">
          🪵 卓上経営ボードゲーム
        </div>

        {/* 湯気の立つコーヒーカップ */}
        <div className="mb-3 flex justify-center" aria-hidden="true">
          <CoffeeMark steam={motionOn} />
        </div>

        <h1
          className={`font-display text-[2.7rem] font-black leading-[1.05] text-paper-ink sm:text-6xl ${
            motionOn ? "animate-breathe" : ""
          }`}
        >
          こんがり商店
        </h1>
        <p className="mt-2 font-display text-base font-bold text-player-strong sm:text-lg">
          利益でいちばんになれ。
        </p>
        <p className="mx-auto mt-3 max-w-sm text-[13px] leading-relaxed text-paper-soft">
          あなたはネットショップの新マネージャー。ライバル3店と全10ラウンド勝負。
          勝つのは“売上”ではなく
          <span className="font-bold text-profit-ink">“利益”</span>
          をいちばん稼いだ店。
        </p>

        {/* 最高記録（真鍮プレート） */}
        {highScore !== null && (
          <div className="mt-5 inline-flex items-center gap-2 rounded-lg">
            <span className="brass-plate inline-flex items-center gap-2 px-3 py-1.5 text-[11px] font-bold">
              <span aria-hidden="true">🏅</span>
              最高記録
              <span className="tnum text-sm font-black">
                ¥{highScore.toLocaleString()}
              </span>
            </span>
          </div>
        )}

        {/* 難易度：木製ディップスイッチ風トグル */}
        <div className="mt-6 text-left">
          <div className="mb-2 text-[11px] font-bold tracking-wider text-paper-soft">
            むずかしさ
          </div>
          <div
            role="radiogroup"
            aria-label="むずかしさ"
            className="grid grid-cols-3 gap-2"
          >
            {DIFF.map((d) => {
              const on = difficulty === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    setDifficulty(d.id);
                    play("tick");
                  }}
                  className={`wood-btn btn-physical min-h-[60px] rounded-xl px-2 py-2 text-center transition ${
                    on ? "brass-frame" : "opacity-80 hover:opacity-100"
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 text-sm font-bold">
                    {/* ディップスイッチ：ON時に上、OFF時に下 */}
                    <span
                      aria-hidden="true"
                      className={`inline-block h-3.5 w-2.5 rounded-[2px] border border-black/30 ${
                        on ? "bg-brass shadow-[inset_0_2px_0_rgba(255,255,255,0.5)]" : "bg-wood-deep"
                      }`}
                    />
                    {d.label}
                  </div>
                  <div className="mt-0.5 text-[10px] leading-tight text-[#f3e7d4]">
                    {d.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* はじめる：封印シールを破る大ボタン */}
        <button
          type="button"
          onClick={() => {
            play("confirm");
            onStart(difficulty, false);
          }}
          className="stamp-btn btn-physical mt-5 min-h-[56px] w-full rounded-2xl px-6 py-4 text-lg font-black font-display"
        >
          はじめる（ガイド付き）▶
        </button>

        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => {
              play("click");
              setShowHow(true);
            }}
            className="paper-card btn-physical min-h-[44px] flex-1 px-4 py-2.5 text-sm font-bold text-paper-ink"
          >
            あそびかた
          </button>
          <button
            type="button"
            onClick={() => {
              play("click");
              onStart(difficulty, true);
            }}
            className="paper-card btn-physical min-h-[44px] flex-1 px-4 py-2.5 text-sm font-bold text-paper-ink"
          >
            全部入りモード
          </button>
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-paper-soft">
          ガイド付きは、価格→仕入れ→広告→クーポンの順に1つずつ解放して学べます。
          全部入りモードは最初から全機能（解説トーストなし・上級者向け）。
        </p>
      </motion.div>

      {/* ライバル紹介ロスター（対戦相手が生きてる感） */}
      <motion.div
        initial={motionOn ? { opacity: 0, y: 16 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
        className="mt-5 w-full max-w-md"
      >
        <div className="mb-2 flex items-center gap-2 px-1 text-[11px] font-bold text-paper-soft">
          <span className="h-px flex-1 bg-paper-edge" />
          本日のライバル3店
          <span className="h-px flex-1 bg-paper-edge" />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {RIVALS.map(({ kind, dot }) => {
            const p = PERSONA[kind];
            return (
              <div
                key={kind}
                className="paper-card paper-grain relative flex items-start gap-2 p-3 text-left"
              >
                <span
                  className="text-2xl leading-none"
                  aria-hidden="true"
                >
                  {p.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${dot}`}
                      aria-hidden="true"
                    />
                    <span className="text-[13px] font-bold leading-tight text-paper-ink">
                      {p.alias}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-paper-soft">
                    {p.blurb}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>

      {showHow && <HowToPlay onClose={() => setShowHow(false)} />}
    </div>
  );
}

/** 湯気の立つコーヒーカップ（軽量inline SVG）。steam=true で湯気が揺れる。 */
function CoffeeMark({ steam }: { steam: boolean }) {
  return (
    <svg
      width="76"
      height="76"
      viewBox="0 0 76 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* 湯気 */}
      <g stroke="var(--paper-soft, #6f5b49)" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.6">
        <path d="M30 18 C26 14 34 11 30 6">
          {steam && (
            <animate
              attributeName="opacity"
              values="0.2;0.7;0.2"
              dur="2.4s"
              repeatCount="indefinite"
            />
          )}
        </path>
        <path d="M46 18 C42 14 50 11 46 6">
          {steam && (
            <animate
              attributeName="opacity"
              values="0.7;0.2;0.7"
              dur="2.4s"
              repeatCount="indefinite"
            />
          )}
        </path>
      </g>
      {/* 受け皿 */}
      <ellipse cx="38" cy="64" rx="26" ry="5" fill="var(--brass-deep, #8a5a2b)" opacity="0.85" />
      {/* カップ本体 */}
      <path
        d="M18 28 H58 L54 56 C53.4 60 50 62 46 62 H30 C26 62 22.6 60 22 56 Z"
        fill="var(--player, #6366f1)"
      />
      {/* コーヒー面 */}
      <ellipse cx="38" cy="29" rx="20" ry="4.4" fill="#3a2c22" />
      {/* 取っ手（真鍮） */}
      <path
        d="M58 32 C68 32 68 48 56 48"
        stroke="var(--brass, #b08d57)"
        strokeWidth="4.5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}
