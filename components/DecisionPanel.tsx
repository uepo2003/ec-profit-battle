"use client";

import { SKU_IDS } from "@/lib/balance";
import ProductCard from "./ProductCard";
import GhostPreview from "./GhostPreview";
import { useSettings } from "@/hooks/useSettings";
import type {
  SkuId,
  SkuAction,
  StoreActions,
  UnlockState,
  Store,
} from "@/lib/types";
import type { Projection } from "@/lib/sim";

export default function DecisionPanel({
  store,
  actions,
  unlocks,
  projection,
  onChange,
  onCommit,
  onStandard,
}: {
  store: Store;
  actions: StoreActions;
  unlocks: UnlockState;
  projection: Projection;
  onChange: (sku: SkuId, patch: Partial<SkuAction>) => void;
  onCommit: () => void;
  onStandard: () => void;
}) {
  const { play } = useSettings();

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-paper-ink">
          🎛 今ラウンドの作戦
        </h2>
        <button
          onClick={() => {
            play("tick");
            onStandard();
          }}
          title="仕入れ・広告・クーポンを標準値に置き換えます（価格はそのまま）"
          className="wood-btn btn-physical px-3 py-1.5 text-xs font-bold"
        >
          標準値で埋める
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {SKU_IDS.map((id, i) => (
          <ProductCard
            key={id}
            skuId={id}
            index={i}
            store={store}
            action={actions[id]}
            unlocks={unlocks}
            onChange={(patch) => onChange(id, patch)}
          />
        ))}
      </div>

      <GhostPreview projection={projection} unlocks={unlocks} />

      <button
        onClick={() => {
          play("confirm");
          onCommit();
        }}
        className="stamp-btn btn-physical w-full px-6 py-4 text-lg font-black"
      >
        <span className="font-display">このラウンドを確定する</span>
        <span className="ml-1 text-sm font-normal opacity-90">トンッと押す ⊙</span>
      </button>
    </section>
  );
}
