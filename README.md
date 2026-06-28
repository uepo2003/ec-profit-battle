# 利益でいちばんになれ。— EC利益バトル

「AI Commerce Agent Hackathon」を、人間が直感で遊べる短時間の戦略ゲームに落とし込んだブラウザ完結アプリ。
あなたはネットショップの新マネージャー。ライバルAIショップ3店と全10ラウンド勝負し、**累積利益**でいちばんを目指します。

> いちばんの体験：「安くすれば数は売れる／広告を盛れば目立つ」と実行すると、**売上は伸びても利益は削れる**。
> 結果モーダルで **売上ランキング → 利益ランキング** の順に開示し、その乖離を毎ラウンド体感させます。

## 技術スタック
- Next.js 14（App Router）/ TypeScript / Tailwind CSS
- framer-motion（演出）・canvas-confetti（紙吹雪）・recharts（推移グラフ）
- **完全クライアントサイド**：DB・APIルート・サーバーアクション・環境変数は不要。Vercel に置くだけで動く。
- シミュレーション本体 `lib/sim.ts` は **純粋関数・決定論的**（同じシードで再現可能）。

## ディレクトリ
```
app/            画面遷移の親（title / playing / gameover）と layout
components/     Hud / MarketPanel / DecisionPanel / ProductCard / ResultModal / Leaderboard / ProfitChart / TitleScreen / HowToPlay / GameOver
lib/            types / balance / rng / sim（解決エンジン）/ agents（対戦AI）/ format
hooks/          useGame（useReducer によるゲーム進行）/ useCountUp
lib/__tests__/  sim のユニットテスト（Vitest）
```

## ローカルで動かす
```bash
npm install
npm run dev      # http://localhost:3000
```

## ビルド & テスト
```bash
npm run build    # 型エラー・lintエラーなしで通る
npm run test     # Vitest（sim の3本のユニットテスト）
```

## デプロイ（Vercel・環境変数不要）
**推奨（GitHub 連携）**
1. このフォルダを GitHub リポジトリにプッシュ
2. [vercel.com](https://vercel.com) で New Project → リポジトリを Import
3. Next.js が自動検出され、そのままデプロイ

**CLI**
```bash
npm i -g vercel
vercel           # 初回セットアップ（プロジェクト直下で実行）
vercel --prod    # 本番反映
```

## 遊び方（要点）
- 順位は**累積利益**で決まる。売れた数ではなく“残った利益”が大事。10ラウンドで決着。
- ガイド付きモードは **価格 → 仕入れ → 広告 → クーポン** の順に1つずつ解放して学べます。
- 「全部入りモード」は最初から全レバー解放（上級者向け）。
- 操作：スライダーで各レバーを調整 →「このラウンドを確定」。`Enter` キーでも確定／次へ進めます。
- `prefers-reduced-motion`・スマホ縦持ち・キーボード操作に対応。
