"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useGame } from "@/hooks/useGame";
import { SettingsProvider, useSettings } from "@/hooks/useSettings";
import { maxRounds, UNLOCK_ROUND } from "@/lib/balance";
import Hud from "@/components/Hud";
import MarketPanel from "@/components/MarketPanel";
import DecisionPanel from "@/components/DecisionPanel";
import ResultModal from "@/components/ResultModal";
import Leaderboard from "@/components/Leaderboard";
import ProfitChart from "@/components/ProfitChart";
import TitleScreen from "@/components/TitleScreen";
import GameOver from "@/components/GameOver";
import HowToPlay from "@/components/HowToPlay";

const HS_KEY = "ec-profit-battle:highscore";

const UNLOCK_NOTE: Record<number, { title: string; body: string }> = {
  [UNLOCK_ROUND.buy]: {
    title: "📦 仕入れを解放！",
    body: "品切れは売り逃し、抱えすぎは保管費＆現金圧迫。需要を読んで補充しよう。",
  },
  [UNLOCK_ROUND.ad]: {
    title: "📣 広告を解放！",
    body: "広告は効くが効果は逓減。盛りすぎはコスト倒れに注意。",
  },
  [UNLOCK_ROUND.coupon]: {
    title: "🎫 クーポンを解放！",
    body: "数は増えるが、値引いた分だけ粗利は減る。使いどころが勝負。",
  },
};

function Game() {
  const game = useGame();
  const { state, unlocks, standings, player, projection } = game;
  const { play, motionOn } = useSettings();
  const [highScore, setHighScore] = useState<number | null>(null);
  const [unlockNote, setUnlockNote] = useState<number | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    try {
      const v = localStorage.getItem(HS_KEY);
      if (v !== null) setHighScore(Number(v));
    } catch {}
  }, []);

  useEffect(() => {
    if (state.phase !== "gameover") return;
    const profit = player.cumulativeProfit;
    setHighScore((prev) => {
      const best = prev === null ? profit : Math.max(prev, profit);
      try {
        localStorage.setItem(HS_KEY, String(best));
      } catch {}
      return best;
    });
  }, [state.phase, player.cumulativeProfit]);

  // レバー解放の告知
  useEffect(() => {
    if (state.phase !== "playing" || state.allFromStart || state.showResult)
      return;
    const note = UNLOCK_NOTE[state.round];
    if (note) {
      setUnlockNote(state.round);
      play("unlock");
      const t = setTimeout(() => setUnlockNote(null), 5000);
      return () => clearTimeout(t);
    }
  }, [state.round, state.phase, state.allFromStart, state.showResult, play]);

  const { nextRound } = game;
  // Enter は結果モーダルを閉じて次へ進めるだけ（誤確定を防ぐため確定はボタン専用）
  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (state.phase !== "playing" || !state.showResult) return;
      if (e.key !== "Enter") return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "BUTTON" || tag === "TEXTAREA") return;
      nextRound();
    },
    [state.phase, state.showResult, nextRound]
  );
  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  if (state.phase === "title") {
    return (
      <TitleScreen onStart={(d, all) => game.newGame(d, all)} highScore={highScore} />
    );
  }

  if (state.phase === "gameover") {
    return (
      <GameOver
        stores={state.stores}
        history={state.history}
        difficulty={state.difficulty}
        onRestart={() => game.toTitle()}
      />
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-3 py-3 sm:px-5 sm:py-4">
      <Hud
        round={state.round}
        cash={player.cash}
        cumulativeProfit={player.cumulativeProfit}
        rank={standings.rankById["player"]}
        combo={state.combo}
        onHelp={() => setShowHelp(true)}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,360px)_1fr]">
        <div className="flex flex-col gap-4">
          <MarketPanel stores={state.stores} trend={state.trend} />
          <Leaderboard sorted={standings.sorted} />
          {state.history.length > 0 && (
            <ProfitChart history={state.history} stores={state.stores} />
          )}
        </div>

        <DecisionPanel
          store={player}
          actions={state.playerActions}
          unlocks={unlocks}
          projection={projection}
          onChange={game.setAction}
          onCommit={game.commitRound}
          onStandard={game.standardFill}
        />
      </div>

      {/* レバー解放トースト */}
      <AnimatePresence>
        {unlockNote !== null && UNLOCK_NOTE[unlockNote] && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={motionOn ? { y: 40, opacity: 0 } : false}
            animate={{ y: 0, opacity: 1 }}
            exit={motionOn ? { opacity: 0 } : { opacity: 1 }}
            className="paper-card paper-grain fixed bottom-4 left-1/2 z-40 w-[min(92vw,460px)] -translate-x-1/2 p-4 brass-frame"
          >
            <div className="font-display text-sm font-bold text-brass-deep">
              {UNLOCK_NOTE[unlockNote].title}
            </div>
            <div className="mt-1 text-xs text-paper-ink">
              {UNLOCK_NOTE[unlockNote].body}
            </div>
            <button
              onClick={() => setUnlockNote(null)}
              aria-label="通知を閉じる"
              className="mt-2 inline-flex min-h-[44px] items-center text-xs font-bold text-paper-soft underline"
            >
              閉じる
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {state.showResult && state.lastResult && (
        <ResultModal
          result={state.lastResult}
          onNext={game.nextRound}
          isLastRound={state.round >= maxRounds}
          combo={state.combo}
        />
      )}

      {showHelp && <HowToPlay onClose={() => setShowHelp(false)} />}
    </main>
  );
}

export default function Page() {
  return (
    <SettingsProvider>
      <Game />
    </SettingsProvider>
  );
}
