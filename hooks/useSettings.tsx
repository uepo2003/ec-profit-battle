"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import { useSound, type Sfx } from "./useSound";

interface SettingsValue {
  calm: boolean; // 演出をおとなしくする（CALM）
  toggleCalm: () => void;
  soundOn: boolean;
  toggleSound: () => void;
  play: (s: Sfx) => void;
  /** モーション演出を出してよいか（CALMでも reduced-motion でもない） */
  motionOn: boolean;
}

const Ctx = createContext<SettingsValue | null>(null);

const CALM_KEY = "ec-profit-battle:calm";

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const sound = useSound();
  const [calm, setCalm] = useState(false);
  const [reduced, setReduced] = useState(false);
  const touched = useRef(false);

  useEffect(() => {
    const rm = prefersReducedMotion();
    setReduced(rm);
    try {
      const v = localStorage.getItem(CALM_KEY);
      if (v !== null) {
        setCalm(v === "1");
        touched.current = true;
      } else if (rm) {
        setCalm(true); // reduced-motion なら CALM 初期化
      }
    } catch {}
  }, []);

  const toggleCalm = useCallback(() => {
    setCalm((prev) => {
      const next = !prev;
      touched.current = true;
      try {
        localStorage.setItem(CALM_KEY, next ? "1" : "0");
      } catch {}
      return next;
    });
  }, []);

  const motionOn = !calm && !reduced;

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.calm = calm ? "1" : "";
  }, [calm]);

  return (
    <Ctx.Provider
      value={{
        calm,
        toggleCalm,
        soundOn: sound.enabled,
        toggleSound: sound.toggle,
        play: sound.play,
        motionOn,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useSettings(): SettingsValue {
  const v = useContext(Ctx);
  if (!v) {
    // プロバイダ外でも壊れないフォールバック
    return {
      calm: false,
      toggleCalm: () => {},
      soundOn: false,
      toggleSound: () => {},
      play: () => {},
      motionOn: true,
    };
  }
  return v;
}
