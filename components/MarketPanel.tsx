"use client";

import { CATEGORIES, CATEGORY_LABEL, SKUS } from "@/lib/balance";
import { yen } from "@/lib/format";
import { PERSONA } from "@/lib/personas";
import type { Store, Category } from "@/lib/types";

/** 黒板のチョーク棒グラフ1本。値が高いほどそのカテゴリが好調。 */
function ChalkTrend({ label, value }: { label: string; value: number }) {
  // 0.8〜1.25 を 0〜100% に正規化
  const pct = Math.round(((value - 0.8) / (1.25 - 0.8)) * 100);
  const hot = value >= 1.1;
  const cold = value <= 0.9;
  // チョーク色：好調＝緑、低調＝赤、ふつう＝白チョーク
  const chalkColor = hot ? "#7fe6b0" : cold ? "#ff9aa6" : "var(--chalk)";
  const tag = hot ? "好調" : cold ? "低調" : "ふつう";

  return (
    <div className="flex items-center gap-2.5">
      <span className="font-display w-10 shrink-0 text-sm text-chalk">{label}</span>
      <div
        className="relative h-4 flex-1 overflow-hidden rounded-sm"
        style={{ background: "rgba(255,255,255,0.07)" }}
      >
        {/* 目盛り（チョークの薄い縦線） */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, transparent 0, transparent 19px, rgba(255,255,255,0.12) 19px, rgba(255,255,255,0.12) 20px)",
          }}
        />
        <div
          className="h-full rounded-sm transition-[width] duration-500 motion-reduce:transition-none"
          style={{
            width: `${Math.max(5, pct)}%`,
            background: chalkColor,
            boxShadow: "0 0 4px rgba(255,255,255,0.35)",
            opacity: 0.92,
          }}
        />
      </div>
      <span
        className="tnum w-14 shrink-0 text-right text-sm"
        style={{ color: chalkColor }}
      >
        ×{value.toFixed(2)}
      </span>
      <span
        className="w-9 shrink-0 text-right text-[11px]"
        style={{ color: chalkColor, opacity: 0.85 }}
      >
        {tag}
      </span>
    </div>
  );
}

export default function MarketPanel({
  stores,
  trend,
}: {
  stores: Store[];
  trend: Record<Category, number>;
}) {
  return (
    <section className="flex flex-col gap-4">
      {/* 上段：店頭の黒板メニュー（今ラウンドのカテゴリ需要） */}
      <div className="chalkboard paper-grain relative p-4 sm:p-5">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="font-display flex items-center gap-1.5 text-base text-chalk">
            <span aria-hidden>📈</span> 本日の売れ筋トレンド
          </h2>
          <span className="text-[11px] text-chalk/70">決める前にチェック</span>
        </div>
        <p className="mb-3 text-[11px] leading-relaxed text-chalk/65">
          高いほどそのカテゴリが売れやすい。仕入れ・価格の前に確認しよう。
        </p>
        <div className="flex flex-col gap-2.5">
          {CATEGORIES.map((c) => (
            <ChalkTrend key={c} label={CATEGORY_LABEL[c]} value={trend[c]} />
          ))}
        </div>
        <div
          className="mt-3 border-t pt-2 text-[10px] text-chalk/50"
          style={{ borderColor: "rgba(255,255,255,0.12)" }}
        >
          食品 / 雑貨 / 家電 ・ 基準 ×1.00
        </div>
      </div>

      {/* 下段：競合の値札ボード（各店の公開情報） */}
      <div className="paper-card paper-grain relative p-4 sm:p-5">
        <h2 className="font-display mb-1 flex items-center gap-1.5 text-base text-paper-ink">
          <span aria-hidden>🏪</span> 競合の値札ボード
        </h2>
        <p className="mb-3 text-[11px] text-paper-soft">
          各店の店頭価格・評価・配送日数（公開情報）。
        </p>

        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-max border-collapse text-xs">
            <thead>
              <tr className="text-paper-soft">
                <th className="px-1.5 py-1.5 text-left font-medium">店</th>
                {SKUS.map((s) => (
                  <th
                    key={s.id}
                    className="px-1.5 py-1.5 text-right font-medium"
                  >
                    {s.name.replace(" 200g", "")}
                  </th>
                ))}
                <th className="px-1.5 py-1.5 text-right font-medium">評価</th>
                <th className="px-1.5 py-1.5 text-right font-medium">配送</th>
              </tr>
            </thead>
            <tbody>
              {stores.map((s) => {
                const isPlayer = s.kind === "player";
                const persona = PERSONA[s.kind];
                return (
                  <tr
                    key={s.id}
                    className="border-t border-paper-edge align-middle"
                    style={
                      isPlayer
                        ? { background: "rgba(99,102,241,0.10)" }
                        : undefined
                    }
                  >
                    <td className="px-1.5 py-2">
                      <span className="flex items-center gap-1.5 whitespace-nowrap">
                        <span
                          className="inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10"
                          style={{ background: s.color }}
                          aria-hidden
                        />
                        <span aria-hidden className="text-[13px] leading-none">
                          {persona.emoji}
                        </span>
                        <span
                          className={
                            isPlayer
                              ? "font-display font-bold text-player-strong"
                              : "text-paper-ink"
                          }
                        >
                          {s.name}
                        </span>
                        {isPlayer && (
                          <span className="shrink-0 rounded-sm bg-player/15 px-1 py-px text-[9px] font-bold text-player-strong">
                            自店
                          </span>
                        )}
                      </span>
                    </td>
                    {SKUS.map((sku) => (
                      <td
                        key={sku.id}
                        className={`tnum px-1.5 py-2 text-right ${
                          isPlayer
                            ? "font-semibold text-paper-ink"
                            : "text-paper-ink"
                        }`}
                      >
                        {yen(s.price[sku.id])}
                      </td>
                    ))}
                    <td className="tnum px-1.5 py-2 text-right text-paper-soft">
                      {s.rating.toFixed(2)}
                    </td>
                    <td className="tnum px-1.5 py-2 text-right text-paper-soft">
                      {s.deliveryDays}日
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
