"use client";

import { useCountUp } from "@/hooks/useCountUp";
import { useSettings } from "@/hooks/useSettings";
import { yen } from "@/lib/format";
import { maxRounds } from "@/lib/balance";

function Stat({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="flex flex-col">
      <span className="text-[10px] font-bold tracking-wide text-paper-soft">
        {label}
      </span>
      <span className="tnum text-base font-black leading-tight sm:text-xl">
        {children}
      </span>
      {hint && <span className="hidden text-[9px] text-paper-soft sm:block">{hint}</span>}
    </div>
  );
}

function BeanMeter({ round }: { round: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-hidden>
      {Array.from({ length: maxRounds }).map((_, i) => (
        <span
          key={i}
          className="h-2 w-2 rounded-full"
          style={{
            background: i < round ? "var(--brass-deep)" : "rgba(58,44,34,.18)",
          }}
        />
      ))}
    </div>
  );
}

function Toggle({
  on,
  onClick,
  label,
  iconOn,
  iconOff,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  iconOn: string;
  iconOff: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      title={label}
      aria-label={`${label}（現在：${on ? "オン" : "オフ"}）`}
      className={`grid h-11 w-11 place-items-center rounded-lg border text-sm transition ${
        on
          ? "border-brass-deep bg-brass-deep/15 text-paper-ink"
          : "border-paper-edge text-paper-soft"
      }`}
    >
      {on ? iconOn : iconOff}
    </button>
  );
}

export default function Hud({
  round,
  cash,
  cumulativeProfit,
  rank,
  combo,
  onHelp,
}: {
  round: number;
  cash: number;
  cumulativeProfit: number;
  rank: number;
  combo: number;
  onHelp: () => void;
}) {
  const { soundOn, toggleSound, calm, toggleCalm } = useSettings();
  const cashV = useCountUp(cash);
  const profitV = useCountUp(cumulativeProfit);

  const profitColor =
    cumulativeProfit > 0
      ? "text-profit-ink"
      : cumulativeProfit < 0
      ? "text-loss-ink"
      : "text-paper-ink";
  const cashColor = cash < 0 ? "text-loss-ink" : "text-paper-ink";
  const rankLabel = ["", "🥇1位", "🥈2位", "🥉3位", "4位"][rank] ?? `${rank}位`;

  return (
    <header className="board paper-grain sticky top-1 z-30 mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2.5 sm:px-4">
      <div className="flex items-center gap-2.5">
        <div className="brass-plate grid h-9 w-9 place-items-center rounded-lg font-display text-sm font-black">
          ☕
        </div>
        <div className="flex flex-col">
          <span className="tnum text-sm font-black text-paper-ink">
            R{round}
            <span className="text-paper-soft"> / {maxRounds}</span>
          </span>
          <BeanMeter round={round} />
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-6">
        <Stat label="現金" hint="在庫を抱えると減る">
          <span className={cashColor}>{yen(cashV)}</span>
        </Stat>
        <Stat label="累積利益" hint="順位はこれで決まる">
          <span className={profitColor}>{yen(profitV)}</span>
        </Stat>
        <Stat label="順位">
          <span className={rank === 1 ? "text-brass-deep" : "text-paper-ink"}>
            {rankLabel}
          </span>
        </Stat>
        {combo >= 2 && (
          <div className="brass-plate flex items-center gap-1 rounded-full px-2 py-1 text-xs font-black">
            🔥{combo}連勝
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          onClick={onHelp}
          title="あそびかた"
          aria-label="あそびかたを開く"
          className="grid h-11 w-11 place-items-center rounded-lg border border-paper-edge text-sm text-paper-soft transition hover:bg-white/40"
        >
          ❓
        </button>
        <Toggle
          on={soundOn}
          onClick={toggleSound}
          label="サウンド"
          iconOn="🔊"
          iconOff="🔇"
        />
        <Toggle
          on={!calm}
          onClick={toggleCalm}
          label="演出（派手さ）"
          iconOn="✨"
          iconOff="🍃"
        />
      </div>
    </header>
  );
}
