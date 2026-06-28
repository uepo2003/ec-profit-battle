// seed付き擬似乱数（mulberry32）。決定論的で再現可能。

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** シードから [min, max] の一様乱数を1つ取り出すヘルパ */
export function randRange(rng: () => number, min: number, max: number): number {
  return min + (max - min) * rng();
}

/** 文字列＋数値から安定したシードを作る */
export function makeSeed(base: number, ...parts: number[]): number {
  let h = base >>> 0;
  for (const p of parts) {
    h = (Math.imul(h ^ (p | 0), 0x9e3779b1) + 0x85ebca6b) | 0;
  }
  return h >>> 0;
}
