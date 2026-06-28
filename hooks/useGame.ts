"use client";

import { useReducer, useMemo, useCallback } from "react";
import {
  SKUS,
  SKU_IDS,
  startCash,
  maxRounds,
  unlocksForRound,
  CATEGORIES,
} from "@/lib/balance";
import { makeSeed } from "@/lib/rng";
import {
  resolveRound,
  nextCategoryTrend,
  previewPlayerOutcome,
  type Projection,
} from "@/lib/sim";
import { decideRivalActions, autoRestock } from "@/lib/agents";
import type {
  Store,
  SkuId,
  StoreActions,
  SkuAction,
  RoundResult,
  Difficulty,
  Phase,
  Category,
  UnlockState,
} from "@/lib/types";

interface RivalDef {
  id: string;
  name: string;
  kind: Store["kind"];
  color: string;
  deliveryDays: number;
}

const PLAYER: RivalDef = {
  id: "player",
  name: "あなたの店",
  kind: "player",
  color: "#6366f1",
  deliveryDays: 2,
};

const RIVALS: RivalDef[] = [
  { id: "discounter", name: "値下げ番長", kind: "discounter", color: "#c2703a", deliveryDays: 4 },
  { id: "adBooster", name: "広告ブースター", kind: "adBooster", color: "#3a8f86", deliveryDays: 3 },
  { id: "steady", name: "堅実派", kind: "steady", color: "#9a8f7d", deliveryDays: 2 },
];

function makeStore(def: RivalDef): Store {
  const inventory = {} as Record<SkuId, number>;
  const price = {} as Record<SkuId, number>;
  const lastSales = {} as Record<SkuId, number>;
  for (const sku of SKUS) {
    inventory[sku.id] = sku.initialInventory;
    price[sku.id] = sku.ref;
    lastSales[sku.id] = 0;
  }
  return {
    ...def,
    cash: startCash,
    cumulativeProfit: 0,
    rating: 1.0,
    inventory,
    price,
    lastSales,
  };
}

function defaultActions(store: Store): StoreActions {
  const a = {} as StoreActions;
  for (const id of SKU_IDS) {
    a[id] = {
      price: store.price[id],
      buyQty: 0,
      adBudget: 0,
      hasCoupon: false,
      couponRate: 0,
    };
  }
  return a;
}

function initialTrend(seed: number): Record<Category, number> {
  const base = {} as Record<Category, number>;
  for (const c of CATEGORIES) base[c] = 1.0;
  return nextCategoryTrend(base, seed);
}

export interface GameState {
  phase: Phase;
  difficulty: Difficulty;
  allFromStart: boolean;
  baseSeed: number;
  round: number;
  stores: Store[];
  trend: Record<Category, number>;
  playerActions: StoreActions;
  history: RoundResult[];
  lastResult: RoundResult | null;
  showResult: boolean;
  combo: number; // 利益1位の連勝数
}

/** ロック中レバーを自動/無効化したプレイヤーの最終アクション */
function buildPlayerFinal(state: GameState): StoreActions {
  const u = unlocksForRound(state.round, state.allFromStart);
  const player = state.stores[0];
  const auto = autoRestock(player, state.round);
  const out = {} as StoreActions;
  for (const id of SKU_IDS) {
    const pa = state.playerActions[id];
    out[id] = {
      price: pa.price,
      buyQty: u.buy ? Math.max(0, Math.floor(pa.buyQty)) : auto[id].buyQty,
      adBudget: u.ad ? Math.max(0, Math.floor(pa.adBudget)) : 0,
      hasCoupon: u.coupon ? pa.hasCoupon : false,
      couponRate: u.coupon ? pa.couponRate : 0,
    };
  }
  return out;
}

type Action =
  | { type: "NEW_GAME"; difficulty: Difficulty; allFromStart: boolean; seed: number }
  | { type: "SET_ACTION"; sku: SkuId; patch: Partial<SkuAction> }
  | { type: "STANDARD_FILL" }
  | { type: "COMMIT_ROUND" }
  | { type: "NEXT_ROUND" }
  | { type: "TO_TITLE" };

function initState(): GameState {
  const seed = 1234567;
  const player = makeStore(PLAYER);
  return {
    phase: "title",
    difficulty: "normal",
    allFromStart: false,
    baseSeed: seed,
    round: 1,
    stores: [makeStore(PLAYER), ...RIVALS.map(makeStore)],
    trend: initialTrend(makeSeed(seed, 1)),
    playerActions: defaultActions(player),
    history: [],
    lastResult: null,
    showResult: false,
    combo: 0,
  };
}

function unlocksFor(state: GameState): UnlockState {
  return unlocksForRound(state.round, state.allFromStart);
}

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "NEW_GAME": {
      const stores = [makeStore(PLAYER), ...RIVALS.map(makeStore)];
      const player = stores[0];
      return {
        ...state,
        phase: "playing",
        difficulty: action.difficulty,
        allFromStart: action.allFromStart,
        baseSeed: action.seed,
        round: 1,
        stores,
        trend: initialTrend(makeSeed(action.seed, 1)),
        playerActions: defaultActions(player),
        history: [],
        lastResult: null,
        showResult: false,
        combo: 0,
      };
    }

    case "SET_ACTION": {
      const cur = state.playerActions[action.sku];
      return {
        ...state,
        playerActions: {
          ...state.playerActions,
          [action.sku]: { ...cur, ...action.patch },
        },
      };
    }

    case "STANDARD_FILL": {
      const player = state.stores[0];
      const u = unlocksFor(state);
      const restock = autoRestock(player, state.round); // 1.3倍補充
      const a = {} as StoreActions;
      for (const id of SKU_IDS) {
        a[id] = {
          price: state.playerActions[id].price,
          buyQty: u.buy ? restock[id].buyQty : 0,
          adBudget: u.ad ? 2000 : 0,
          hasCoupon: false,
          couponRate: 0,
        };
      }
      return { ...state, playerActions: a };
    }

    case "COMMIT_ROUND": {
      const u = unlocksFor(state);

      // プレイヤーの最終アクション（ロック中のレバーは自動/無効化）
      const playerFinal = buildPlayerFinal(state);

      // ライバルのアクション
      const actions: Record<string, StoreActions> = { player: playerFinal };
      for (let i = 1; i < state.stores.length; i++) {
        const s = state.stores[i];
        actions[s.id] = decideRivalActions(
          s,
          state.stores,
          state.round,
          state.difficulty,
          u
        );
      }

      const seed = makeSeed(state.baseSeed, state.round, 99);
      const { result, nextStores } = resolveRound({
        round: state.round,
        stores: state.stores,
        actions,
        categoryTrend: state.trend,
        seed,
      });

      const wonRound = result.profitRanking[0] === "player";

      return {
        ...state,
        stores: nextStores,
        history: [...state.history, result],
        lastResult: result,
        showResult: true,
        combo: wonRound ? state.combo + 1 : 0,
      };
    }

    case "NEXT_ROUND": {
      if (state.round >= maxRounds) {
        return { ...state, phase: "gameover", showResult: false };
      }
      const nextRound = state.round + 1;
      const trend = nextCategoryTrend(
        state.trend,
        makeSeed(state.baseSeed, nextRound)
      );
      const player = state.stores[0];
      return {
        ...state,
        round: nextRound,
        trend,
        playerActions: defaultActions(player),
        showResult: false,
        lastResult: null,
      };
    }

    case "TO_TITLE":
      return { ...initState() };

    default:
      return state;
  }
}

export function useGame() {
  const [state, dispatch] = useReducer(reducer, undefined, initState);

  const unlocks = useMemo(() => unlocksFor(state), [state]);

  // 累積利益による現在順位（storeId -> rank 1..4）
  const standings = useMemo(() => {
    const sorted = [...state.stores].sort(
      (a, b) => b.cumulativeProfit - a.cumulativeProfit
    );
    const rankById: Record<string, number> = {};
    sorted.forEach((s, i) => (rankById[s.id] = i + 1));
    return { sorted, rankById };
  }, [state.stores]);

  const player = state.stores[0];

  // ライブ予測（幽霊の二山）。ライバルは据え置き仮定の見積り。
  const projection: Projection = useMemo(
    () =>
      previewPlayerOutcome(state.stores, buildPlayerFinal(state), state.trend),
    [state]
  );

  const newGame = useCallback(
    (difficulty: Difficulty, allFromStart: boolean) =>
      dispatch({
        type: "NEW_GAME",
        difficulty,
        allFromStart,
        seed: 1234567 + (allFromStart ? 7 : 0),
      }),
    []
  );
  const setAction = useCallback(
    (sku: SkuId, patch: Partial<SkuAction>) =>
      dispatch({ type: "SET_ACTION", sku, patch }),
    []
  );
  const standardFill = useCallback(() => dispatch({ type: "STANDARD_FILL" }), []);
  const commitRound = useCallback(() => dispatch({ type: "COMMIT_ROUND" }), []);
  const nextRound = useCallback(() => dispatch({ type: "NEXT_ROUND" }), []);
  const toTitle = useCallback(() => dispatch({ type: "TO_TITLE" }), []);

  return {
    state,
    unlocks,
    standings,
    player,
    projection,
    newGame,
    setAction,
    standardFill,
    commitRound,
    nextRound,
    toTitle,
  };
}
