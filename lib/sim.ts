// 純粋・決定論的なラウンド解決エンジン。副作用なし。
// 同じ (stores, actions, seed) なら必ず同じ結果になる。

import {
  adImpact,
  adHalf,
  couponAppeal,
  baseReturn,
  returnHandling,
  shipping,
  storage,
  getSku,
  SKU_IDS,
  RATING_MIN,
  RATING_MAX,
  RATING_UP,
  RATING_DOWN,
  TREND_MIN,
  TREND_MAX,
  TREND_STEP,
  CATEGORIES,
} from "./balance";
import { mulberry32 } from "./rng";
import type {
  Store,
  SkuId,
  SkuAction,
  StoreActions,
  ResolveInput,
  ResolveOutput,
  RoundResult,
  StoreRoundResult,
  SkuResult,
  RivalMove,
  Category,
} from "./types";

export const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

/** 次ラウンドのカテゴリ需要トレンドを決定（ランダムウォーク・クランプ） */
export function nextCategoryTrend(
  prev: Record<Category, number>,
  seed: number
): Record<Category, number> {
  const rng = mulberry32(seed);
  const out = {} as Record<Category, number>;
  for (const c of CATEGORIES) {
    const delta = (rng() * 2 - 1) * TREND_STEP;
    out[c] = clamp(prev[c] + delta, TREND_MIN, TREND_MAX);
  }
  return out;
}

/** 1SKUの有効クーポン率（couponが無効なら0） */
function effectiveCouponRate(a: SkuAction): number {
  return a.hasCoupon ? clamp(a.couponRate, 0, 0.9) : 0;
}

interface Prepared {
  store: Store;
  // 仕入れ・広告を現金内にクランプした後の値
  inventory: Record<SkuId, number>;
  cashAfterBuy: number;
  buySpend: number;
  actions: StoreActions;
  adEff: Record<SkuId, number>;
  effPrice: Record<SkuId, number>;
}

/**
 * 仕入れ・広告を現金の範囲にクランプし、購入を在庫へ反映する。
 * 破綻防止：買える数・出せる広告の上限でカット。
 */
function prepareStore(store: Store, raw: StoreActions): Prepared {
  let cash = store.cash;
  const inventory: Record<SkuId, number> = { ...store.inventory };
  const actions = {} as StoreActions;

  // 1) 仕入れ（現金の範囲で買える数にカット）
  let buySpend = 0;
  for (const id of SKU_IDS) {
    const sku = getSku(id);
    const want = Math.max(0, Math.floor(raw[id].buyQty));
    const affordable = Math.max(0, Math.floor(cash / sku.cost));
    const qty = Math.min(want, affordable);
    cash -= qty * sku.cost;
    buySpend += qty * sku.cost;
    inventory[id] = inventory[id] + qty;
    actions[id] = { ...raw[id], buyQty: qty };
  }

  // 2) 広告（残現金を超える合計はスケールダウン）
  let adTotal = 0;
  for (const id of SKU_IDS) adTotal += Math.max(0, actions[id].adBudget);
  if (adTotal > cash && adTotal > 0) {
    const scale = Math.max(0, cash) / adTotal;
    for (const id of SKU_IDS) {
      actions[id] = {
        ...actions[id],
        adBudget: Math.floor(actions[id].adBudget * scale),
      };
    }
  }

  const adEff = {} as Record<SkuId, number>;
  const effPrice = {} as Record<SkuId, number>;
  for (const id of SKU_IDS) {
    const a = actions[id];
    adEff[id] = adImpact * (a.adBudget / (a.adBudget + adHalf));
    effPrice[id] = a.price * (1 - effectiveCouponRate(a));
  }

  return { store, inventory, cashAfterBuy: cash, buySpend, actions, adEff, effPrice };
}

/** 1SKU・1店の魅力度 */
function attractionOf(p: Prepared, id: SkuId): number {
  const sku = getSku(id);
  const a = p.actions[id];
  const eff = p.effPrice[id];
  const priceTerm = Math.pow(sku.ref / eff, sku.elasticity);
  const adEff = p.adEff[id];
  const cr = effectiveCouponRate(a);
  const couponEff = a.hasCoupon ? couponAppeal * cr : 0;
  const deliveryFactor = 1 + (3 - p.store.deliveryDays) * 0.03;
  return (
    priceTerm *
    (1 + adEff) *
    (1 + couponEff) *
    deliveryFactor *
    p.store.rating
  );
}

/**
 * ラウンドを解決する。純粋関数。
 */
export function resolveRound(input: ResolveInput): ResolveOutput {
  const { round, stores, actions, categoryTrend, seed } = input;
  const rng = mulberry32(seed);

  // 各店を準備（仕入れ・広告のクランプ）
  const prepared: Prepared[] = stores.map((s) =>
    prepareStore(s, actions[s.id])
  );

  // SKUごとに魅力度を計算し、需要を按分
  const demandMap: Record<string, Record<SkuId, number>> = {};
  for (const p of prepared) demandMap[p.store.id] = {} as Record<SkuId, number>;

  for (const id of SKU_IDS) {
    const sku = getSku(id);
    const M = sku.baseDemand * categoryTrend[sku.category];
    const attrs = prepared.map((p) => attractionOf(p, id));
    const sum = attrs.reduce((a, b) => a + b, 0) || 1;
    prepared.forEach((p, i) => {
      demandMap[p.store.id][id] = (M * attrs[i]) / sum;
    });
  }

  // 各店の損益と状態更新
  const perStore: StoreRoundResult[] = [];
  const nextStores: Store[] = [];

  for (const p of prepared) {
    const s = p.store;
    let grossSales = 0;
    let couponDiscount = 0;
    let cogs = 0;
    let adCost = 0;
    let shipCost = 0;
    let returnCost = 0;
    let storageCost = 0;
    let realSales = 0;
    const skuResults: SkuResult[] = [];
    const nextInventory: Record<SkuId, number> = { ...p.inventory };
    const nextLastSales: Record<SkuId, number> = { ...s.lastSales };
    const nextPrice: Record<SkuId, number> = { ...s.price };
    let anyStockout = false;

    for (const id of SKU_IDS) {
      const sku = getSku(id);
      const a = p.actions[id];
      const inv = p.inventory[id];
      const demand = demandMap[s.id][id];
      const sales = Math.min(Math.round(demand), inv);
      const stockout = demand > inv;
      if (stockout) anyStockout = true;

      // 返品率：安すぎるほど増える
      const returnRate = clamp(
        baseReturn + Math.max(0, 0.8 - a.price / sku.ref) * 0.3,
        0,
        0.18
      );
      const returned = Math.round(sales * returnRate);
      const kept = sales - returned;
      const eff = p.effPrice[id];
      const endInv = inv - kept; // 返品分は再入庫

      grossSales += a.price * kept;
      couponDiscount += (a.price - eff) * kept;
      cogs += sku.cost * kept;
      adCost += a.adBudget;
      shipCost += shipping * kept;
      returnCost += returnHandling * returned;
      storageCost += storage * endInv;
      realSales += eff * kept;

      nextInventory[id] = endInv;
      nextLastSales[id] = sales;
      nextPrice[id] = a.price;

      skuResults.push({
        skuId: id,
        price: a.price,
        effPrice: eff,
        demand,
        sales,
        returned,
        kept,
        stockout,
        endInventory: endInv,
        adBudget: a.adBudget,
        couponDiscount: (a.price - eff) * kept,
      });
    }

    const profit =
      grossSales -
      couponDiscount -
      cogs -
      adCost -
      shipCost -
      returnCost -
      storageCost;

    // 現金：原価は仕入れ時に支出済み
    const cash =
      p.cashAfterBuy + realSales - adCost - shipCost - returnCost - storageCost;

    const cumulativeProfit = s.cumulativeProfit + profit;

    // 評価更新
    const rating = clamp(
      s.rating + (anyStockout ? RATING_DOWN : RATING_UP),
      RATING_MIN,
      RATING_MAX
    );

    perStore.push({
      storeId: s.id,
      storeName: s.name,
      kind: s.kind,
      color: s.color,
      grossSales,
      couponDiscount,
      cogs,
      adCost,
      shipCost,
      returnCost,
      storageCost,
      profit,
      cash,
      cumulativeProfit,
      skuResults,
    });

    nextStores.push({
      ...s,
      cash,
      cumulativeProfit,
      rating,
      inventory: nextInventory,
      price: nextPrice,
      lastSales: nextLastSales,
    });
  }

  // ランキング（このラウンド）
  const salesRanking = [...perStore]
    .sort((a, b) => b.grossSales - a.grossSales)
    .map((r) => r.storeId);
  const profitRanking = [...perStore]
    .sort((a, b) => b.profit - a.profit)
    .map((r) => r.storeId);

  // ライバルの動きフィード
  const rivalMoves = buildRivalMoves(stores, prepared);

  // 1行の学び
  const insight = buildInsight(perStore, salesRanking, profitRanking);

  // rng を1回踏んで次シードのばらつきに寄与（決定論は保たれる）
  void rng();

  const result: RoundResult = {
    round,
    categoryTrend,
    perStore,
    rivalMoves,
    salesRanking,
    profitRanking,
    insight,
  };

  return { result, nextStores };
}

export interface Projection {
  grossSales: number;
  profit: number;
  cash: number; // 確定後の予測現金
  totalUnits: number; // 予測販売数（全SKU合計）
  perSku: Record<
    SkuId,
    { sales: number; kept: number; profit: number; stockout: boolean; effPrice: number }
  >;
}

/**
 * プレイヤーの暫定アクションから「予測される結果」を推定する純粋関数。
 * ライバルは現在の公開情報（現在価格・現在在庫）のまま動かないと仮定する
 * → 方向性のある見積り。実際はライバルが動くので結果は一致しない（驚きを残す）。
 */
export function previewPlayerOutcome(
  stores: Store[],
  playerActions: StoreActions,
  trend: Record<Category, number>,
  playerId = "player"
): Projection {
  const actions: Record<string, StoreActions> = {};
  for (const s of stores) {
    if (s.id === playerId) {
      actions[s.id] = playerActions;
    } else {
      // ライバルは「今のまま据え置き」と仮定
      const hold = {} as StoreActions;
      for (const id of SKU_IDS) {
        hold[id] = {
          price: s.price[id],
          buyQty: 0,
          adBudget: 0,
          hasCoupon: false,
          couponRate: 0,
        };
      }
      actions[s.id] = hold;
    }
  }

  const { result } = resolveRound({
    round: 0,
    stores,
    actions,
    categoryTrend: trend,
    seed: 1,
  });

  const me = result.perStore.find((r) => r.storeId === playerId)!;
  const perSku = {} as Projection["perSku"];
  let totalUnits = 0;
  for (const sr of me.skuResults) {
    totalUnits += sr.sales;
    // SKU単位の概算利益（按分なしの素朴計算）
    const sku = getSku(sr.skuId);
    const skuProfit =
      sr.price * sr.kept -
      sr.couponDiscount -
      sku.cost * sr.kept -
      sr.adBudget -
      shipping * sr.kept -
      returnHandling * sr.returned -
      storage * sr.endInventory;
    perSku[sr.skuId] = {
      sales: sr.sales,
      kept: sr.kept,
      profit: skuProfit,
      stockout: sr.stockout,
      effPrice: sr.effPrice,
    };
  }

  return {
    grossSales: me.grossSales,
    profit: me.profit,
    cash: me.cash,
    totalUnits,
    perSku,
  };
}

/** ライバル（非プレイヤー）の動きを短文化 */
function buildRivalMoves(stores: Store[], prepared: Prepared[]): RivalMove[] {
  const moves: RivalMove[] = [];
  for (const p of prepared) {
    if (p.store.kind === "player") continue;
    moves.push({
      storeName: p.store.name,
      color: p.store.color,
      text: describeMove(p),
    });
  }
  return moves;
}

function describeMove(p: Prepared): string {
  const s = p.store;
  // 最も価格が動いたSKU
  let biggest: { id: SkuId; from: number; to: number; rate: number } | null =
    null;
  for (const id of SKU_IDS) {
    const from = s.price[id];
    const to = p.actions[id].price;
    const rate = (to - from) / from;
    if (!biggest || Math.abs(rate) > Math.abs(biggest.rate)) {
      biggest = { id, from, to, rate };
    }
  }
  const couponSku = SKU_IDS.find((id) => p.actions[id].hasCoupon);
  const totalAd = SKU_IDS.reduce((a, id) => a + p.actions[id].adBudget, 0);

  if (couponSku) {
    const rate = Math.round(p.actions[couponSku].couponRate * 100);
    return `${getSku(couponSku).name}に${rate}%クーポンを投入`;
  }
  if (biggest && biggest.rate <= -0.04) {
    return `${getSku(biggest.id).name}を¥${Math.round(
      biggest.to
    ).toLocaleString()}に値下げ`;
  }
  if (biggest && biggest.rate >= 0.04) {
    return `${getSku(biggest.id).name}を¥${Math.round(
      biggest.to
    ).toLocaleString()}に値上げ`;
  }
  if (totalAd >= 8000) return `広告費を¥${totalAd.toLocaleString()}に増額`;
  if (totalAd >= 3000) return `広告を堅実に出稿（¥${totalAd.toLocaleString()}）`;
  return "在庫を控えめに補充して様子見";
}

function buildInsight(
  perStore: StoreRoundResult[],
  salesRanking: string[],
  profitRanking: string[]
): string {
  const byId = new Map(perStore.map((r) => [r.storeId, r]));
  const salesTop = byId.get(salesRanking[0]);
  const profitTop = byId.get(profitRanking[0]);
  if (!salesTop || !profitTop) return "";

  if (salesTop.storeId !== profitTop.storeId) {
    return `売上1位は「${salesTop.storeName}」。でも利益1位は「${profitTop.storeName}」。売上の大きさ＝儲けじゃない！`;
  }
  if (profitTop.profit < 0) {
    return "全店そろって赤字のラウンド。安売りと広告の出しすぎに注意。";
  }
  return `「${profitTop.storeName}」が売上も利益も制覇。バランスの勝利。`;
}
