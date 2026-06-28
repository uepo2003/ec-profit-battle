import { describe, it, expect } from "vitest";
import { resolveRound } from "@/lib/sim";
import { SKUS, startCash } from "@/lib/balance";
import type { Store, SkuId, StoreActions, SkuAction, Category } from "@/lib/types";

function makeStore(overrides: {
  inventory?: Partial<Record<SkuId, number>>;
  price?: Partial<Record<SkuId, number>>;
}): Store {
  const inventory = {} as Record<SkuId, number>;
  const price = {} as Record<SkuId, number>;
  const lastSales = {} as Record<SkuId, number>;
  for (const sku of SKUS) {
    inventory[sku.id] = overrides.inventory?.[sku.id] ?? 0;
    price[sku.id] = overrides.price?.[sku.id] ?? sku.ref;
    lastSales[sku.id] = 0;
  }
  return {
    id: "player",
    name: "テスト店",
    kind: "player",
    color: "#000",
    deliveryDays: 2,
    cash: startCash,
    cumulativeProfit: 0,
    rating: 1.0,
    inventory,
    price,
    lastSales,
  };
}

function actions(perSku: Partial<Record<SkuId, Partial<SkuAction>>>): StoreActions {
  const a = {} as StoreActions;
  for (const sku of SKUS) {
    a[sku.id] = {
      price: sku.ref,
      buyQty: 0,
      adBudget: 0,
      hasCoupon: false,
      couponRate: 0,
      ...perSku[sku.id],
    };
  }
  return a;
}

const FLAT_TREND: Record<Category, number> = {
  food: 1.0,
  goods: 1.0,
  appliance: 1.0,
};

describe("resolveRound", () => {
  it("① 売上は高いが利益はマイナスになる（安売り＋返品＋諸経費）", () => {
    // beans を安く大量に売る。雑貨/家電は在庫0で寄与なし。
    const store = makeStore({
      inventory: { beans: 300, tumbler: 0, grinder: 0 },
      price: { beans: 800 },
    });
    const act = actions({
      beans: { price: 800, adBudget: 5000 },
    });

    const { result } = resolveRound({
      round: 1,
      stores: [store],
      actions: { player: act },
      categoryTrend: FLAT_TREND,
      seed: 1,
    });

    const r = result.perStore[0];
    expect(r.grossSales).toBeGreaterThan(100000); // 売上は大きい
    expect(r.profit).toBeLessThan(0); // でも利益はマイナス
  });

  it("② 品切れ時は sales が在庫上限で頭打ちになる", () => {
    const store = makeStore({
      inventory: { beans: 30, tumbler: 0, grinder: 0 },
      price: { beans: 1480 },
    });
    const act = actions({ beans: { price: 1480 } });

    const { result } = resolveRound({
      round: 1,
      stores: [store],
      actions: { player: act },
      categoryTrend: FLAT_TREND,
      seed: 1,
    });

    const beans = result.perStore[0].skuResults.find((s) => s.skuId === "beans")!;
    expect(beans.demand).toBeGreaterThan(30); // 需要は在庫を上回る
    expect(beans.sales).toBe(30); // 在庫で頭打ち
    expect(beans.stockout).toBe(true);
  });

  it("③ クーポンの実売価格と値引計上が式どおり", () => {
    const store = makeStore({
      inventory: { beans: 200, tumbler: 0, grinder: 0 },
      price: { beans: 1000 },
    });
    const act = actions({
      beans: { price: 1000, hasCoupon: true, couponRate: 0.2 },
    });

    const { result } = resolveRound({
      round: 1,
      stores: [store],
      actions: { player: act },
      categoryTrend: FLAT_TREND,
      seed: 1,
    });

    const beans = result.perStore[0].skuResults.find((s) => s.skuId === "beans")!;
    // 実売価格 = 1000 * (1 - 0.2) = 800
    expect(beans.effPrice).toBe(800);
    // 値引計上 = (price - effPrice) * kept
    expect(beans.couponDiscount).toBe((1000 - 800) * beans.kept);
    // 売上は定価ベース、クーポン値引は別計上
    expect(result.perStore[0].grossSales).toBe(1000 * beans.kept);
    expect(result.perStore[0].couponDiscount).toBe(200 * beans.kept);
  });
});
