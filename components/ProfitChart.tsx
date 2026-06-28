"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import type { RoundResult, Store } from "@/lib/types";
import { useSettings } from "@/hooks/useSettings";

// 方眼ノートの色味（藍の薄罫・茶インク）
const GRID_INK = "rgba(58, 44, 34, 0.10)"; // 薄い方眼罫
const AXIS_INK = "#6f5b49"; // paper-soft 茶系の軸ラベル
const ZERO_INK = "#fb7185"; // loss 色の見切り線

/** 付箋（sticky-note）風の明るいツールチップ */
function NoteTooltip({
  active,
  payload,
  label,
  stores,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ dataKey?: string | number; value?: number }>;
  label?: number | string;
  stores: Store[];
}) {
  if (!active || !payload || payload.length === 0) return null;

  // dataKey(=store.id) 順を stores の並びに合わせて表示
  const rows = stores
    .map((s) => {
      const p = payload.find((q) => String(q.dataKey) === s.id);
      if (!p || typeof p.value !== "number") return null;
      return { store: s, value: p.value };
    })
    .filter((r): r is { store: Store; value: number } => r !== null);

  if (rows.length === 0) return null;

  return (
    <div className="sticky-note min-w-[9.5rem] -rotate-1 px-3 py-2">
      <div className="font-display mb-1 text-[11px] font-bold tracking-wide">
        ラウンド {label}
      </div>
      <ul className="space-y-0.5">
        {rows.map(({ store, value }) => (
          <li
            key={store.id}
            className="flex items-center justify-between gap-3 text-[11px]"
          >
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-2 w-2 rounded-full ring-1 ring-black/20"
                style={{ backgroundColor: store.color }}
                aria-hidden
              />
              <span className="max-w-[5.5rem] truncate">{store.name}</span>
            </span>
            <span className="tnum font-bold">
              ¥{value.toLocaleString()}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ProfitChart({
  history,
  stores,
}: {
  history: RoundResult[];
  stores: Store[];
}) {
  const { motionOn } = useSettings();

  // ラウンドごとの累積利益を各店ぶん展開（ロジック不変）
  const data = [
    {
      round: 0,
      ...Object.fromEntries(stores.map((s) => [s.id, 0])),
    },
    ...history.map((h) => ({
      round: h.round,
      ...Object.fromEntries(
        h.perStore.map((r) => [r.storeId, Math.round(r.cumulativeProfit)])
      ),
    })),
  ];

  const lastRound = data[data.length - 1]?.round;

  return (
    <section className="paper-card paper-grain relative p-4">
      <h2 className="font-display mb-3 flex items-center gap-1.5 text-sm font-bold text-paper-ink">
        <span aria-hidden>📈</span>
        累積利益の推移
        <span className="ml-auto text-[10px] font-normal text-paper-soft">
          グラフ用紙
        </span>
      </h2>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 8, right: 10, bottom: 0, left: -6 }}
          >
            {/* 薄い藍の方眼 */}
            <CartesianGrid stroke={GRID_INK} strokeDasharray="0" />
            <XAxis
              dataKey="round"
              stroke={AXIS_INK}
              tick={{ fill: AXIS_INK, fontSize: 11 }}
              tickLine={{ stroke: GRID_INK }}
              axisLine={{ stroke: "rgba(58,44,34,0.25)" }}
              tickFormatter={(v) => `R${v}`}
            />
            <YAxis
              stroke={AXIS_INK}
              tick={{ fill: AXIS_INK, fontSize: 11 }}
              tickLine={{ stroke: GRID_INK }}
              axisLine={{ stroke: "rgba(58,44,34,0.25)" }}
              tickFormatter={(v) => `${Math.round(v / 1000)}k`}
              width={44}
            />
            <Tooltip
              cursor={{ stroke: "rgba(99,102,241,0.35)", strokeWidth: 1.5 }}
              content={<NoteTooltip stores={stores} />}
            />
            {/* ゼロ基準＝赤い見切り線 */}
            <ReferenceLine
              y={0}
              stroke={ZERO_INK}
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
            {stores.map((s) => {
              const isPlayer = s.kind === "player";
              return (
                <Line
                  key={s.id}
                  type="monotone"
                  dataKey={s.id}
                  name={s.name}
                  stroke={isPlayer ? "var(--player)" : s.color}
                  strokeWidth={isPlayer ? 3.5 : 1.8}
                  // 最終ラウンドの点を大きめに
                  dot={(props: { cx?: number; cy?: number; payload?: { round?: number } }) => {
                    const { cx, cy, payload } = props;
                    if (
                      cx == null ||
                      cy == null ||
                      payload?.round !== lastRound
                    ) {
                      return <g key={`${s.id}-nodot`} />;
                    }
                    return (
                      <circle
                        key={`${s.id}-last`}
                        cx={cx}
                        cy={cy}
                        r={isPlayer ? 5 : 3.5}
                        fill={isPlayer ? "var(--player)" : s.color}
                        stroke="#efe6d4"
                        strokeWidth={1.5}
                      />
                    );
                  }}
                  activeDot={{
                    r: isPlayer ? 5 : 4,
                    stroke: "#efe6d4",
                    strokeWidth: 1.5,
                  }}
                  isAnimationActive={motionOn}
                />
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
