"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Sfx = "click" | "confirm" | "cash" | "win" | "lose" | "unlock" | "tick";

const KEY = "ec-profit-battle:sound";

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC =
      window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

/** 軽量なシンセSE。外部アセット不要。 */
function blip(
  freqs: number[],
  opt: { type?: OscillatorType; dur?: number; gain?: number; gap?: number } = {}
) {
  const ac = audio();
  if (!ac) return;
  if (ac.state === "suspended") ac.resume();
  const { type = "sine", dur = 0.12, gain = 0.06, gap = 0.07 } = opt;
  freqs.forEach((f, i) => {
    const t0 = ac.currentTime + i * gap;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  });
}

const PATTERNS: Record<Sfx, () => void> = {
  click: () => blip([520], { type: "triangle", dur: 0.06, gain: 0.04 }),
  tick: () => blip([880], { type: "square", dur: 0.03, gain: 0.02 }),
  confirm: () => blip([523, 784], { type: "triangle", dur: 0.12, gain: 0.05, gap: 0.06 }),
  cash: () =>
    blip([1318, 1568, 2093], { type: "sine", dur: 0.14, gain: 0.05, gap: 0.05 }),
  unlock: () => blip([659, 988, 1319], { type: "triangle", dur: 0.16, gain: 0.05, gap: 0.08 }),
  win: () =>
    blip([523, 659, 784, 1046], { type: "sawtooth", dur: 0.22, gain: 0.05, gap: 0.11 }),
  lose: () => blip([330, 247, 196], { type: "sawtooth", dur: 0.2, gain: 0.05, gap: 0.1 }),
};

export function useSound() {
  const [enabled, setEnabled] = useState(false);
  const enabledRef = useRef(false);

  useEffect(() => {
    try {
      const v = localStorage.getItem(KEY);
      const on = v === "1";
      setEnabled(on);
      enabledRef.current = on;
    } catch {}
  }, []);

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      enabledRef.current = next;
      try {
        localStorage.setItem(KEY, next ? "1" : "0");
      } catch {}
      if (next) audio()?.resume();
      return next;
    });
  }, []);

  const play = useCallback((s: Sfx) => {
    if (!enabledRef.current) return;
    try {
      PATTERNS[s]();
    } catch {}
  }, []);

  return { enabled, toggle, play };
}
