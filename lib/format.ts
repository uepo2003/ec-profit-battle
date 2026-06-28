// 表示用フォーマッタ

export function yen(n: number): string {
  const r = Math.round(n);
  return (r < 0 ? "−¥" : "¥") + Math.abs(r).toLocaleString("ja-JP");
}

export function signedYen(n: number): string {
  const r = Math.round(n);
  if (r > 0) return "+¥" + r.toLocaleString("ja-JP");
  if (r < 0) return "−¥" + Math.abs(r).toLocaleString("ja-JP");
  return "¥0";
}

export function pct(n: number): string {
  return Math.round(n * 100) + "%";
}
