"use client";

import { useEffect, useId, useRef } from "react";

const PHRASE = "Produksi yang pas — ";

export default function Marquee() {
  const pathId = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement | null>(null);
  const textRef = useRef<SVGTextElement | null>(null);
  const textPathRef = useRef<SVGTextPathElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const text = textRef.current;
    const textPath = textPathRef.current;
    if (!svg || !text || !textPath) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let phraseLength = 0;
    let frame = 0;
    let visible = true;
    let pageVisible = !document.hidden;
    let last = 0;
    let offset = 0;

    const measure = () => {
      const total = text.getComputedTextLength();
      phraseLength = total > 0 ? total / 5 : 0;
      if (reduced) textPath.setAttribute("startOffset", "0");
    };

    const tick = (now: number) => {
      frame = 0;
      if (visible && pageVisible && phraseLength > 0) {
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
        last = now;
        offset -= 70 * dt;
        if (offset <= -phraseLength) offset += phraseLength;
        textPath.setAttribute("startOffset", offset.toFixed(2));
      } else {
        last = 0;
      }
      if (!reduced) frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!frame && !reduced) frame = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      pageVisible = !document.hidden;
      last = 0;
      start();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        last = 0;
        if (visible) start();
      },
      { rootMargin: "120px" },
    );

    document.fonts.ready.then(measure).catch(measure);
    measure();
    observer.observe(svg);
    document.addEventListener("visibilitychange", onVisibility);
    start();

    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div className="ribbon" aria-hidden="true">
      <svg
        ref={svgRef}
        viewBox="0 0 1440 260"
        preserveAspectRatio="none"
        className="ribbon-svg"
      >
        <path
          id={pathId}
          d="M-260 70 C 120 30, 380 210, 760 190 S 1300 40, 1700 70"
          fill="none"
          stroke="var(--cream)"
          strokeWidth="150"
        />
        <text ref={textRef} className="ribbon-text" dy="29">
          <textPath ref={textPathRef} href={`#${pathId}`} startOffset="0">
            {Array.from({ length: 5 }, () => PHRASE).join("")}
          </textPath>
        </text>
      </svg>
    </div>
  );
}
