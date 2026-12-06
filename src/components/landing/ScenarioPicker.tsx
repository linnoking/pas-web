"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  SCENARIOS,
  SCENARIO_EVENT,
  SCENARIO_VALUES,
  type Scenario,
} from "./scenarios";

export function emitScenario(scenario: Scenario) {
  window.dispatchEvent(
    new CustomEvent(SCENARIO_EVENT, { detail: { scenario } }),
  );
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function ScenarioPicker() {
  const [scenario, setScenario] = useState<Scenario>("cerah");
  const [shownValue, setShownValue] = useState(SCENARIO_VALUES.cerah);
  const valueRef = useRef(SCENARIO_VALUES.cerah);
  const frameRef = useRef<number | null>(null);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const select = useCallback((next: Scenario, focus = false) => {
    setScenario(next);
    emitScenario(next);

    if (focus) {
      const index = SCENARIOS.findIndex((item) => item.id === next);
      buttonRefs.current[index]?.focus();
    }
  }, []);

  useEffect(() => {
    emitScenario("cerah");
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  useEffect(() => {
    const target = SCENARIO_VALUES[scenario];
    const from = valueRef.current;

    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);

    if (from === target || prefersReducedMotion()) {
      valueRef.current = target;
      setShownValue(target);
      return;
    }

    const started = performance.now();
    const duration = 500;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(from + (target - from) * eased);
      valueRef.current = value;
      setShownValue(value);
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick);
      } else {
        valueRef.current = target;
        frameRef.current = null;
      }
    };

    frameRef.current = requestAnimationFrame(tick);
  }, [scenario]);

  const onKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const direction =
      event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
    const nextIndex =
      (index + direction + SCENARIOS.length) % SCENARIOS.length;
    select(SCENARIOS[nextIndex].id, true);
  };

  return (
    <div className="scenario-wrap intro-reveal">
      <div
        className="scenario-picker"
        role="radiogroup"
        aria-label="Pilih skenario cuaca"
      >
        {SCENARIOS.map((item, index) => {
          const active = item.id === scenario;
          return (
            <button
              key={item.id}
              ref={(element) => {
                buttonRefs.current[index] = element;
              }}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={active ? 0 : -1}
              className={`scenario-pill${active ? " is-active" : ""}`}
              onClick={() => select(item.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="scenario-result">
        <span className="scenario-number" aria-hidden="true">
          {shownValue}
        </span>
        <span className="scenario-unit">porsi</span>
      </div>
      <span className="sr-only" aria-live="polite">
        {SCENARIOS.find((item) => item.id === scenario)?.label}:{" "}
        {SCENARIO_VALUES[scenario]} porsi.
      </span>
      <p className="fine-print scenario-note">Contoh dari data demo.</p>
      <a className="pill-btn pill-ink scenario-cta" href="/demo">
        Coba demo
      </a>
    </div>
  );
}
