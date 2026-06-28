// 各店の「人格」メタ情報。世界観とライバルの生きてる感を出す。
import type { StoreKind } from "./types";

export interface Persona {
  emoji: string;
  alias: string; // 異名（紹介文）
  blurb: string; // 一言の作戦説明
  taunt: string; // 結果画面などで使える煽り
}

export const PERSONA: Record<StoreKind, Persona> = {
  player: {
    emoji: "🏪",
    alias: "新マネージャー",
    blurb: "あなたの店。価格・仕入れ・広告・クーポンで利益を残せ。",
    taunt: "今日こそ利益でいちばんに。",
  },
  discounter: {
    emoji: "🏷️",
    alias: "安さの暴れん坊",
    blurb: "とにかく値下げで数を取る。でも薄利＆返品で足元がもろい。",
    taunt: "安けりゃ正義！数で押し切るぜ！",
  },
  adBooster: {
    emoji: "📣",
    alias: "広告の申し子",
    blurb: "広告ドカ盛りで目立つ。効果は逓減、コスト倒れに注意。",
    taunt: "目立ってナンボ。広告は裏切らない…はず！",
  },
  steady: {
    emoji: "🧮",
    alias: "利益の堅実派",
    blurb: "手堅いマージンと在庫管理で利益を残す本命。倒すべき相手。",
    taunt: "派手さはいらない。残るのは利益だけ。",
  },
};
