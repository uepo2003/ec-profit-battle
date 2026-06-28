// 対戦AI（ライバル3店）の戦略。各店は前ラウンドの市場平均価格を見て同時に手を出す。

import { getSku, SKU_IDS } from "./balance";
import { clamp } from "./sim";
import type {
  Store,
  SkuId,
  SkuAction,
  StoreActions,
  Difficulty,
  UnlockState,
} from "./types";

/** SKUごとの市場平均価格（全店の現在価格の平均） */
export function marketAvg(stores: Store[]): Record<SkuId, number> {
  const out = {} as Record<SkuId, number>;
  for (const id of SKU_IDS) {
    const sum = stores.reduce((a, s) => a + s.price[id], 0);
    out[id] = sum / stores.length;
  }
  return out;
}

/** 補充見積り：2ラウンド目以降は直近販売、初回は baseDemand/4*1.1 */
function estSales(store: Store, id: SkuId, round: number): number {
  if (round > 1) return store.lastSales[id];
  return (getSku(id).baseDemand / 4) * 1.1;
}

function restockTo(
  store: Store,
  id: SkuId,
  round: number,
  multiplier: number
): number {
  const target = Math.round(estSales(store, id, round) * multiplier);
  return Math.max(0, target - store.inventory[id]);
}

const STEADY_MARGIN: Record<SkuId, number> = {
  beans: 2.2,
  tumbler: 2.0,
  grinder: 1.8,
};

/** 1店ぶんの行動を決める */
export function decideRivalActions(
  store: Store,
  stores: Store[],
  round: number,
  difficulty: Difficulty,
  unlocks: UnlockState
): StoreActions {
  const avg = marketAvg(stores);
  const hard = difficulty === "hard";
  const actions = {} as StoreActions;

  for (const id of SKU_IDS) {
    const sku = getSku(id);
    let price = store.price[id];
    let adBudget = 0;
    let hasCoupon = false;
    let couponRate = 0;
    let buyMult = 1.2;

    if (store.kind === "discounter") {
      // 値下げ番長
      const coef = hard ? 0.84 : 0.88;
      price = Math.max(sku.cost * 1.05, avg[id] * coef);
      adBudget = unlocks.ad ? 1500 : 0;
      buyMult = 1.5;
      if (unlocks.coupon && round % 3 === 0) {
        hasCoupon = true;
        couponRate = 0.1;
      }
    } else if (store.kind === "adBooster") {
      // 広告ブースター
      price = avg[id];
      adBudget = unlocks.ad ? 9000 : 0;
      buyMult = 1.5;
    } else {
      // 堅実派（本命）
      const margin = STEADY_MARGIN[id] * (hard ? 1.08 : 1);
      price = clamp(sku.cost * margin, avg[id] * 0.97, avg[id] * 1.1);
      adBudget = unlocks.ad ? 3500 : 0;
      buyMult = hard ? 1.15 : 1.2;
      if (unlocks.coupon && round % 5 === 0) {
        hasCoupon = true;
        couponRate = 0.08;
      }
    }

    const buyQty = unlocks.buy ? restockTo(store, id, round, buyMult) : 0;

    actions[id] = {
      price: Math.round(price),
      buyQty,
      adBudget,
      hasCoupon,
      couponRate,
    } satisfies SkuAction;
  }

  return actions;
}

/** ガイド付きモードで仕入れがロック中のとき、安全在庫まで自動補充する数 */
export function autoRestock(store: Store, round: number): StoreActions {
  const actions = {} as StoreActions;
  for (const id of SKU_IDS) {
    const buyQty = restockTo(store, id, round, 1.3);
    actions[id] = {
      price: store.price[id],
      buyQty,
      adBudget: 0,
      hasCoupon: false,
      couponRate: 0,
    };
  }
  return actions;
}
