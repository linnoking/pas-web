"use client";

import dynamic from "next/dynamic";
import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

const LandingScene = dynamic(() => import("./LandingScene"), { ssr: false });

class SceneBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFailure();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") || canvas.getContext("webgl"),
    );
  } catch {
    return false;
  }
}

type WebGLState = "checking" | "on" | "off";

export default function LandingExperience() {
  const [webgl, setWebgl] = useState<WebGLState>("checking");
  const introStarted = useRef(false);
  const introDone = useRef(false);
  const sceneReady = useRef(false);
  const cleanupIntro = useRef<(() => void) | null>(null);

  const finishIntro = useCallback(() => {
    const root = document.getElementById("pas-landing");
    const hero = document.getElementById("hero");
    if (root) root.classList.remove("intro-pending");
    if (hero) hero.classList.remove("stagefade");
    cleanupIntro.current?.();
    cleanupIntro.current = null;
    introDone.current = true;
  }, []);

  const startIntro = useCallback(
    (immediate = false) => {
      if (introStarted.current) return;
      introStarted.current = true;

      const root = document.getElementById("pas-landing");
      const hero = document.getElementById("hero");
      if (!root || !hero) return;

      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (reduced || immediate || introDone.current) {
        finishIntro();
        return;
      }

      const animations: Animation[] = [];
      const introElements = Array.from(
        root.querySelectorAll<HTMLElement>(".intro-fade"),
      );
      const chips = Array.from(
        root.querySelectorAll<HTMLElement>(".chip-inner"),
      );

      animations.push(
        hero.animate(
          [
            { opacity: 0, filter: "blur(24px)" },
            { opacity: 1, filter: "blur(0px)" },
          ],
          { duration: 480, easing: "ease-out", fill: "both" },
        ),
      );

      const heroFade = animations[0];
      heroFade.finished
        .then(() => {
          if (introDone.current) return;
          heroFade.cancel();
          hero.classList.remove("stagefade");
        })
        .catch(() => {
          /* Cancelled by finishIntro; the class is removed there. */
        });

      introElements.forEach((element) => {
        animations.push(
          element.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 450,
            delay: 350,
            easing: "ease-out",
            fill: "both",
          }),
        );
      });

      chips.forEach((element, index) => {
        const delay = 700 + index * 100;
        animations.push(
          element.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 400,
            delay,
            easing: "ease-out",
            fill: "both",
          }),
          element.animate(
            [
              { transform: "scale(.6)" },
              { transform: "scale(1)" },
            ],
            {
              duration: 550,
              delay,
              easing: "cubic-bezier(.34,1.56,.64,1)",
              fill: "both",
            },
          ),
        );
      });

      cleanupIntro.current = () => {
        animations.forEach((animation) => {
          try {
            animation.cancel();
          } catch {
            /* no-op */
          }
        });
      };

      let settled = false;
      const settle = () => {
        if (settled) return;
        settled = true;
        finishIntro();
      };

      Promise.allSettled(animations.map((animation) => animation.finished))
        .then(settle)
        .catch(settle);
      window.setTimeout(settle, 2300);
    },
    [finishIntro],
  );

  const handleReady = useCallback(() => {
    sceneReady.current = true;
    setWebgl("on");
    document.documentElement.dataset.webgl = "on";
    startIntro();
  }, [startIntro]);

  const handleUnavailable = useCallback(() => {
    setWebgl("off");
    document.documentElement.dataset.webgl = "off";
    startIntro();
  }, [startIntro]);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let disposed = false;
    let frame = 0;
    let lenis: import("lenis").default | null = null;
    let onClick: ((event: MouseEvent) => void) | null = null;
    let raf: ((time: number) => void) | null = null;
    let removeVisibility: (() => void) | null = null;

    if (reduced) {
      finishIntro();
    }

    const detect = window.setTimeout(() => {
      if (disposed) return;
      if (!supportsWebGL()) {
        document.documentElement.dataset.webgl = "off";
        setWebgl("off");
        document.fonts.ready.then(() => {
          if (!disposed) startIntro();
        });
      } else {
        setWebgl("on");
      }
    }, 0);

    const failsafe = window.setTimeout(() => {
      if (introStarted.current) return;
      if (!sceneReady.current) {
        handleUnavailable();
      } else {
        startIntro(true);
      }
    }, 6000);

    const blocks = Array.from(
      document.querySelectorAll<HTMLElement>(".reveal"),
    );

    if (reduced || !("IntersectionObserver" in window)) {
      blocks.forEach((block) => block.classList.add("is-in"));
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.45 },
      );
      blocks.forEach((block) => observer.observe(block));
      removeVisibility = () => observer.disconnect();
    }

    if (!reduced) {
      let lenisInstance: import("lenis").default | null = null;
      let frameId = 0;

      import("lenis")
        .then(({ default: Lenis }) => {
          if (disposed) return;
          lenisInstance = new Lenis({
            duration: 1.15,
            easing: (t: number) =>
              Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
          });
          lenis = lenisInstance;

          const loop = (time: number) => {
            if (disposed) return;
            lenisInstance?.raf(time);
            frameId = requestAnimationFrame(loop);
          };
          frame = requestAnimationFrame(loop);
          raf = loop;

          onClick = (event: MouseEvent) => {
            const target = event.target as Element | null;
            const link = target?.closest<HTMLAnchorElement>('a[href^="#"]');
            if (!link) return;
            const hash = link.getAttribute("href");
            if (!hash || hash === "#") return;
            event.preventDefault();
            lenisInstance?.scrollTo(hash, { duration: 1.6 });
            window.history.replaceState(null, "", hash);
          };
          document.addEventListener("click", onClick);
        })
        .catch(() => {
          /* Native scrolling remains available. */
        });

      const onVisibility = () => {
        if (document.hidden) {
          if (frameId) cancelAnimationFrame(frameId);
          frameId = 0;
          if (raf) raf = null;
        } else if (lenis && !disposed) {
          const loop = (time: number) => {
            if (disposed) return;
            lenis?.raf(time);
            frameId = requestAnimationFrame(loop);
          };
          frameId = requestAnimationFrame(loop);
          raf = loop;
        }
      };
      document.addEventListener("visibilitychange", onVisibility);
      const previousRemoveVisibility = removeVisibility;
      removeVisibility = () => {
        previousRemoveVisibility?.();
        document.removeEventListener("visibilitychange", onVisibility);
      };
      frame = frameId;
    }

    return () => {
      disposed = true;
      window.clearTimeout(detect);
      window.clearTimeout(failsafe);
      cleanupIntro.current?.();
      if (frame) cancelAnimationFrame(frame);
      if (lenis) lenis.destroy();
      if (onClick) document.removeEventListener("click", onClick);
      removeVisibility?.();
    };
  }, [finishIntro, handleUnavailable, startIntro]);

  return (
    <>
      {webgl === "on" ? (
        <SceneBoundary onFailure={handleUnavailable}>
          <LandingScene onReady={handleReady} onUnavailable={handleUnavailable} />
        </SceneBoundary>
      ) : null}
    </>
  );
}
