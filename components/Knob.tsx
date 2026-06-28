"use client";

import { useRef } from "react";
import { useSettings } from "@/hooks/useSettings";

export default function Knob({
  value,
  min,
  max,
  step,
  onChange,
  ariaLabel,
  loss = false,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  ariaLabel: string;
  loss?: boolean;
}) {
  const { play } = useSettings();
  const last = useRef(0);

  return (
    <input
      type="range"
      className={`knob ${loss ? "knob-loss" : ""}`}
      min={min}
      max={max}
      step={step}
      value={value}
      aria-label={ariaLabel}
      onChange={(e) => {
        const v = Number(e.target.value);
        onChange(v);
        // ティック音は間引く（耳に痛くしない）
        const now =
          typeof performance !== "undefined" ? performance.now() : last.current + 100;
        if (now - last.current > 55) {
          last.current = now;
          play("tick");
        }
      }}
    />
  );
}
