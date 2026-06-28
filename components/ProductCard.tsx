"use client";

import { getSku, UNLOCK_ROUND } from "@/lib/balance";
import { yen, pct } from "@/lib/format";
import { useSettings } from "@/hooks/useSettings";
import Knob from "./Knob";
import ProductIcon from "./ProductIcon";
import type { SkuId, SkuAction, UnlockState, Store } from "@/lib/types";

function Drawer({
  label,
  unlockRound,
}: {
  label: string;
  unlockRound: number;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-dashed border-brass-deep/40 bg-black/[0.03] px-3 py-2 text-xs text-paper-soft">
      <span className="flex items-center gap-1.5">
        <span aria-hidden>🔒</span> {label}
      </span>
      <span className="rounded-full bg-brass-deep/10 px-2 py-0.5 text-[10px]">
        ラウンド{unlockRound}で解放
      </span>
    </div>
  );
}

function Row({
  label,
  value,
  children,
}: {
  label: string;
  value: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-0.5 flex items-center justify-between text-xs text-paper-ink">
        <span>{label}</span>
        <span className="tnum font-bold">{value}</span>
      </div>
      {children}
    </div>
  );
}

const TILTS = [-1.2, 0.8, -0.6];

export default function ProductCard({
  skuId,
  index,
  store,
  action,
  unlocks,
  onChange,
}: {
  skuId: SkuId;
  index: number;
  store: Store;
  action: SkuAction;
  unlocks: UnlockState;
  onChange: (patch: Partial<SkuAction>) => void;
}) {
  const { motionOn, play } = useSettings();
  const sku = getSku(skuId);
  const inv = store.inventory[skuId];
  const effPrice = action.hasCoupon
    ? Math.round(action.price * (1 - action.couponRate))
    : action.price;
  const margin = effPrice - sku.cost;
  const lossPrice = margin < 0;

  const priceMin = Math.round(sku.cost);
  const priceMax = Math.round(sku.ref * 1.4);
  const tilt = motionOn ? TILTS[index % TILTS.length] : 0;

  return (
    <div
      className="paper-card paper-grain relative flex flex-col gap-3 p-4"
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      {/* ヘッダ */}
      <div className="flex items-start gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-paper-edge bg-white/50">
          <ProductIcon skuId={skuId} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[15px] font-bold leading-tight text-paper-ink">
            {sku.name}
          </h3>
          <p className="text-[11px] text-paper-soft">
            {sku.categoryLabel}・原価 <span className="tnum">{yen(sku.cost)}</span>・在庫{" "}
            <span className="tnum">{inv}</span>個
          </p>
        </div>
        {/* 手書き値札 */}
        <div className="tag flex-col items-end !py-1 text-right">
          <span className="text-[9px] text-paper-soft">実売／粗利</span>
          <span className="tnum text-sm font-bold text-paper-ink">{yen(effPrice)}</span>
          <span
            className="tnum text-[11px] font-bold"
            style={{ color: margin >= 0 ? "var(--profit-ink)" : "var(--loss-ink)" }}
          >
            {margin >= 0 ? "+" : ""}
            {yen(margin)}
          </span>
        </div>
      </div>

      {/* 価格（常時） */}
      <Row label="価格" value={yen(action.price)}>
        <Knob
          value={action.price}
          min={priceMin}
          max={priceMax}
          step={10}
          loss={lossPrice}
          ariaLabel={`${sku.name}の価格`}
          onChange={(v) => onChange({ price: v })}
        />
        <div className="flex justify-between text-[10px] text-paper-soft">
          <span>安い＝数は出るが薄利</span>
          <span>定価 <span className="tnum">{yen(sku.ref)}</span></span>
        </div>
      </Row>

      {/* 仕入れ */}
      {unlocks.buy ? (
        <Row
          label="仕入れ"
          value={
            <>
              +{action.buyQty}個{" "}
              <span className="tnum text-[10px] font-normal text-paper-soft">
                （{yen(action.buyQty * sku.cost)}）
              </span>
            </>
          }
        >
          <Knob
            value={action.buyQty}
            min={0}
            max={300}
            step={5}
            ariaLabel={`${sku.name}の仕入れ数`}
            onChange={(v) => onChange({ buyQty: v })}
          />
        </Row>
      ) : (
        <Drawer label="仕入れ" unlockRound={UNLOCK_ROUND.buy} />
      )}

      {/* 広告 */}
      {unlocks.ad ? (
        <Row label="広告費" value={yen(action.adBudget)}>
          <Knob
            value={action.adBudget}
            min={0}
            max={15000}
            step={500}
            ariaLabel={`${sku.name}の広告費`}
            onChange={(v) => onChange({ adBudget: v })}
          />
          <div className="text-[10px] text-paper-soft">効果は逓減。盛りすぎ注意。</div>
        </Row>
      ) : (
        <Drawer label="広告" unlockRound={UNLOCK_ROUND.ad} />
      )}

      {/* クーポン（ミシン目チケット） */}
      {unlocks.coupon ? (
        <div>
          <button
            type="button"
            onClick={() => {
              const next = !action.hasCoupon;
              play(next ? "confirm" : "tick");
              onChange({
                hasCoupon: next,
                couponRate: next && action.couponRate === 0 ? 0.1 : action.couponRate,
              });
            }}
            aria-pressed={action.hasCoupon}
            className={`flex w-full items-center justify-between rounded-lg border-2 border-dashed px-3 py-1.5 text-xs font-bold transition ${
              action.hasCoupon
                ? "border-brass-deep bg-[#fff8ec] text-paper-ink"
                : "border-paper-edge text-paper-soft"
            }`}
            style={action.hasCoupon ? { transform: "rotate(-1.5deg)" } : undefined}
          >
            <span>🎫 クーポン{action.hasCoupon ? "（投入中）" : "を出す"}</span>
            {action.hasCoupon && (
              <span className="tnum">{pct(action.couponRate)}引き</span>
            )}
          </button>
          {action.hasCoupon && (
            <Knob
              value={action.couponRate}
              min={0.05}
              max={0.3}
              step={0.05}
              ariaLabel={`${sku.name}のクーポン率`}
              onChange={(v) => onChange({ couponRate: v })}
            />
          )}
        </div>
      ) : (
        <Drawer label="クーポン" unlockRound={UNLOCK_ROUND.coupon} />
      )}
    </div>
  );
}
