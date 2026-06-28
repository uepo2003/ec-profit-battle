// ゲーム全体の型定義

export type SkuId = "beans" | "tumbler" | "grinder";
export type Category = "food" | "goods" | "appliance";

/** 商品マスタ（不変） */
export interface SkuDef {
  id: SkuId;
  name: string;
  category: Category;
  categoryLabel: string;
  cost: number; // 原価
  ref: number; // 定価
  baseDemand: number; // 基準需要
  elasticity: number; // 価格弾力性
  initialInventory: number;
}

/** プレイヤー/ライバルの種別 */
export type StoreKind = "player" | "discounter" | "adBooster" | "steady";

/** 1店舗の状態 */
export interface Store {
  id: string;
  name: string;
  kind: StoreKind;
  color: string; // 識別色
  deliveryDays: number;
  cash: number;
  cumulativeProfit: number;
  rating: number; // 店舗評価 [0.85, 1.15]
  inventory: Record<SkuId, number>;
  price: Record<SkuId, number>; // 現在価格
  lastSales: Record<SkuId, number>; // 直近販売数（AI補充見積り用）
}

/** 1商品に対する1ラウンドの意思決定 */
export interface SkuAction {
  price: number;
  buyQty: number; // 仕入れ数
  adBudget: number; // 広告費
  hasCoupon: boolean;
  couponRate: number; // 0〜1（例 0.1 = 10%）
}

export type StoreActions = Record<SkuId, SkuAction>;

/** どのレバーが解放されているか */
export interface UnlockState {
  price: boolean;
  buy: boolean;
  ad: boolean;
  coupon: boolean;
}

/** 1店舗・1SKUの計算結果明細 */
export interface SkuResult {
  skuId: SkuId;
  price: number;
  effPrice: number;
  demand: number;
  sales: number; // 在庫上限後の販売数
  returned: number;
  kept: number; // 返品を除いた実売
  stockout: boolean;
  endInventory: number;
  adBudget: number;
  couponDiscount: number;
}

/** 1店舗・1ラウンドの損益（P/L） */
export interface StoreRoundResult {
  storeId: string;
  storeName: string;
  kind: StoreKind;
  color: string;
  grossSales: number; // 売上
  couponDiscount: number; // クーポン値引
  cogs: number; // 原価
  adCost: number; // 広告費
  shipCost: number; // 配送費
  returnCost: number; // 返品処理費
  storageCost: number; // 在庫保管費
  profit: number; // 利益
  cash: number; // ラウンド終了時の現金
  cumulativeProfit: number; // 累積利益
  skuResults: SkuResult[];
}

/** ライバルの動きの短文フィード */
export interface RivalMove {
  storeName: string;
  color: string;
  text: string;
}

/** 1ラウンドの解決結果 */
export interface RoundResult {
  round: number;
  categoryTrend: Record<Category, number>;
  perStore: StoreRoundResult[];
  rivalMoves: RivalMove[];
  salesRanking: string[]; // storeId（売上降順）
  profitRanking: string[]; // storeId（累積利益降順）
  insight: string; // 1行の学び
}

/** ラウンド解決の入力（決定論） */
export interface ResolveInput {
  round: number;
  stores: Store[]; // 解決前の各店
  actions: Record<string, StoreActions>; // storeId -> actions
  categoryTrend: Record<Category, number>;
  seed: number;
}

/** ラウンド解決の出力 */
export interface ResolveOutput {
  result: RoundResult;
  nextStores: Store[]; // 状態更新後の各店
}

export type Difficulty = "easy" | "normal" | "hard";
export type Phase = "title" | "playing" | "gameover";
