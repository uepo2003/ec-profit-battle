"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useSettings } from "@/hooks/useSettings";

const LEVERS = [
  {
    icon: "💴",
    name: "価格",
    desc: "安くすると数は売れるが、1個あたりの儲けは薄くなる。安すぎると返品も増える。",
  },
  {
    icon: "📦",
    name: "仕入れ",
    desc: "品切れは売り逃し。でも抱えすぎると保管費がかかり、現金が在庫に化けて圧迫される。",
  },
  {
    icon: "📣",
    name: "広告",
    desc: "出すと目立って売れやすい。ただし効果は逓減（盛るほど効きが鈍る）。盛りすぎはコスト倒れ。",
  },
  {
    icon: "🎫",
    name: "クーポン",
    desc: "魅力が増えて数は伸びる。でも値引いた分だけ粗利は減る。使いどころが勝負。",
  },
];

const RULES = [
  "順位は累積利益で決まる",
  "売れた数ではなく“残った利益”が大事",
  "10ラウンドで決着",
];

export default function HowToPlay({ onClose }: { onClose: () => void }) {
  const { motionOn, play } = useSettings();
  const closeRef = useRef<HTMLButtonElement>(null);

  const handleClose = () => {
    play("click");
    onClose();
  };

  // 開いたら閉じるボタンへフォーカス、Esc で閉じる
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      initial={motionOn ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-wood-deep/70 p-3 sm:items-center"
    >
      <motion.div
        initial={motionOn ? { scale: 0.96, opacity: 0, y: 8 } : false}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className="board paper-grain my-auto w-full max-w-lg p-5 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label="あそびかた"
      >
        {/* 見出し（真鍮プレートの題字） */}
        <div className="mb-4 flex items-center gap-3">
          <span
            className="brass-plate font-display shrink-0 px-3 py-1 text-base"
            aria-hidden="true"
          >
            あそびかた
          </span>
          <span className="text-2xl" aria-hidden="true">
            ☕️
          </span>
        </div>

        <p className="mb-5 text-sm leading-relaxed text-paper-ink">
          あなたはネットショップのマネージャー。ライバルAIショップ3店と10ラウンド勝負します。
          勝つのは
          <span className="tag font-display mx-1 align-middle text-sm">
            <span className="text-paper-soft">売上でなく</span>
            <strong className="text-player-strong">利益</strong>
          </span>
          をいちばん稼いだ店。
        </p>

        {/* 4レバーの説明カード */}
        <div className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {LEVERS.map((l) => (
            <div
              key={l.name}
              className="paper-card flex gap-3 p-3"
            >
              <span
                className="brass-frame grid h-9 w-9 shrink-0 place-items-center rounded-full bg-paper-edge text-xl"
                aria-hidden="true"
              >
                {l.icon}
              </span>
              <div className="min-w-0">
                <div className="font-display text-sm font-bold text-paper-ink">
                  {l.name}
                </div>
                <div className="mt-0.5 text-xs leading-snug text-paper-soft">
                  {l.desc}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 3行ルール（黒板パネル） */}
        <div className="chalkboard relative mb-5 overflow-hidden p-4">
          <div className="font-display mb-2 flex items-center gap-2 text-sm text-chalk">
            <span aria-hidden="true">✎</span>
            3行ルール
          </div>
          <ol className="space-y-1.5">
            {RULES.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-chalk/95">
                <span className="font-display mt-px shrink-0 font-bold text-brass-bright">
                  {i + 1}.
                </span>
                <span className="leading-snug">{r}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* 閉じる（スタンプ確定ボタン） */}
        <button
          ref={closeRef}
          onClick={handleClose}
          className="stamp-btn btn-physical font-display w-full px-6 py-3 text-base font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass-deep"
        >
          わかった！はじめる
        </button>
      </motion.div>
    </motion.div>
  );
}
