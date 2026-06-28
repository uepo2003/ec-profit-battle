// ゲームバランス定数。後から調整しやすいよう全てここに集約する。
import type { SkuDef, Category } from "./types";

// --- グローバル定数（仕様 3.2） ---
export const adImpact = 0.8; // 広告効果の最大係数
export const adHalf = 4000; // この広告費で最大効果の半分（逓減）
export const couponAppeal = 1.5; // クーポンの心理的な追加魅力
export const baseReturn = 0.06; // 基本返品率
export const returnHandling = 250; // 返品1件あたりの処理費(¥)
export const shipping = 180; // 配送費(¥/個・出荷分のみ)
export const storage = 8; // 在庫保管費(¥/個/ラウンド・期末在庫)
export const maxRounds = 10;
export const startCash = 200000;

// --- 商品マスタ（仕様 3.1） ---
export const SKUS: SkuDef[] = [
  {
    id: "beans",
    name: "コーヒー豆 200g",
    category: "food",
    categoryLabel: "食品",
    cost: 600,
    ref: 1480,
    baseDemand: 200,
    elasticity: 2.5,
    initialInventory: 60,
  },
  {
    id: "tumbler",
    name: "タンブラー",
    category: "goods",
    categoryLabel: "雑貨",
    cost: 800,
    ref: 2200,
    baseDemand: 120,
    elasticity: 1.8,
    initialInventory: 40,
  },
  {
    id: "grinder",
    name: "コーヒーミル",
    category: "appliance",
    categoryLabel: "家電",
    cost: 2500,
    ref: 4980,
    baseDemand: 50,
    elasticity: 1.3,
    initialInventory: 20,
  },
];

export const SKU_IDS = SKUS.map((s) => s.id);

export const CATEGORIES: Category[] = ["food", "goods", "appliance"];
export const CATEGORY_LABEL: Record<Category, string> = {
  food: "食品",
  goods: "雑貨",
  appliance: "家電",
};

export function getSku(id: string): SkuDef {
  const s = SKUS.find((x) => x.id === id);
  if (!s) throw new Error(`unknown sku: ${id}`);
  return s;
}

// --- 評価（rating）の更新幅 ---
export const RATING_MIN = 0.85;
export const RATING_MAX = 1.15;
export const RATING_UP = 0.015; // 品切れなし
export const RATING_DOWN = -0.03; // 品切れあり

// --- カテゴリ需要トレンドのランダムウォーク ---
export const TREND_MIN = 0.8;
export const TREND_MAX = 1.25;
export const TREND_STEP = 0.16; // ±この範囲で動く

// --- レバー解放スケジュール（ガイド付きモード） ---
// round（1始まり）ごとに、そのラウンドで解放済みのレバー
export function unlocksForRound(round: number, allFromStart: boolean) {
  if (allFromStart) {
    return { price: true, buy: true, ad: true, coupon: true };
  }
  return {
    price: true, // 常に
    buy: round >= 3,
    ad: round >= 4,
    coupon: round >= 5,
  };
}

// 各レバーが解放されるラウンド（説明カード表示用）
export const UNLOCK_ROUND = {
  price: 1,
  buy: 3,
  ad: 4,
  coupon: 5,
} as const;
