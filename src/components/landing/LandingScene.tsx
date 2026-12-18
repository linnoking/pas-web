"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createJar } from "./jar";
import { SCENARIO_EVENT, type Scenario } from "./scenarios";

const MAX_DPR = 2;
const MAX_DPR_SMALL = 1.5;
const FOV = 28;
const CAMERA_Z = 10;

function pixelRatio() {
  const cap = isSmallViewport() ? MAX_DPR_SMALL : MAX_DPR;
  return Math.min(window.devicePixelRatio || 1, cap);
}

type Pose = {
  x: number;
  y: number;
  h: number;
  roll: number;
  pitch: number;
};

const DESKTOP_POSES: Pose[] = [
  { x: 0.65, y: 0.5, h: 0.55, roll: 0, pitch: 0 },
  { x: 0.75, y: 0.56, h: 0.7, roll: 12, pitch: 10 },
  { x: 0.24, y: 0.5, h: 0.54, roll: -5, pitch: -4 },
  { x: 0.74, y: 0.54, h: 0.64, roll: 18, pitch: -12 },
];

const SMALL_POSES: Pose[] = [
  { x: 0.6, y: 0.66, h: 0.27, roll: 0, pitch: 0 },
  { x: 0.55, y: 0.81, h: 0.26, roll: 8, pitch: 6 },
  { x: 0.45, y: 0.81, h: 0.26, roll: -4, pitch: -4 },
  { x: 0.55, y: 0.82, h: 0.23, roll: 10, pitch: -8 },
];

function easeInOutCubic(value: number) {
  return value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

function easeOutCubic(value: number) {
  return 1 - Math.pow(1 - value, 3);
}

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function isSmallViewport() {
  return window.innerWidth < 820 || window.innerWidth / window.innerHeight < 0.8;
}


export default function LandingScene({
  onReady,
  onUnavailable,
}: {
  onReady: () => void;
  onUnavailable: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      onUnavailable();
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      FOV,
      window.innerWidth / window.innerHeight,
      0.1,
      100,
    );
    camera.position.set(0, 0, CAMERA_Z);

    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = environment;

    const key = new THREE.DirectionalLight(0xffffff, 1.2);
    key.position.set(2, 3, 4);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x9ec0ff, 0.9);
    rim.position.set(-3, 1.5, -2);
    scene.add(rim);

    const place = new THREE.Group();
    const spin = new THREE.Group();
    place.add(spin);
    scene.add(place);

    const jar = createJar();

    let sectionTops = [0, 0, 0, 0];
    let vw = 1;
    let vh = 1;

    const getSectionTops = () =>
      ["hero", "s2", "s3", "s4"].map((id) => {
        const element = document.getElementById(id);
        if (!element) return 0;
        return element.getBoundingClientRect().top + window.scrollY;
      });

    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      renderer.setPixelRatio(pixelRatio());
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      vh = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAMERA_Z;
      vw = vh * camera.aspect;
      sectionTops = getSectionTops();
    };
    resize();

    let display = { ...DESKTOP_POSES[0] };
    let initialized = false;
    let introStartedAt = performance.now();
    let spinYaw = 0;
    let lastTime = 0;
    let frame = 0;
    let running = false;
    let ready = false;
    let canvasVisible = true;
    let scenario: Scenario = "cerah";

    const onScenario = (event: Event) => {
      const detail = (event as CustomEvent<{ scenario?: Scenario }>).detail;
      if (!detail?.scenario || detail.scenario === scenario) return;
      scenario = detail.scenario;
      jar.triggerWobble(performance.now());
    };
    window.addEventListener(SCENARIO_EVENT, onScenario);

    const onResize = () => resize();
    window.addEventListener("resize", onResize);

    let dragging = false;
    let dragLastX = 0;

    const onPointerDown = (event: PointerEvent) => {
      if (!isSmallViewport()) return;
      dragging = true;
      dragLastX = event.clientX;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      const dx = event.clientX - dragLastX;
      dragLastX = event.clientX;
      spinYaw += dx * 0.012;
    };

    const onPointerUp = () => {
      dragging = false;
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    const onContextLost = (event: Event) => {
      event.preventDefault();
      if (!disposed) onUnavailable();
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    let reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const onReducedChange = (event: MediaQueryListEvent) => {
      reduceMotion = event.matches;
    };
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedQuery.addEventListener("change", onReducedChange);

    const intersection = new IntersectionObserver(
      ([entry]) => {
        canvasVisible = entry.isIntersecting;
        if (
          ready &&
          canvasVisible &&
          !document.hidden &&
          !frame &&
          !disposed
        ) {
          lastTime = 0;
          running = true;
          frame = requestAnimationFrame(loop);
        }
      },
      { threshold: 0 },
    );
    intersection.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
      } else if (ready && canvasVisible && !running && !disposed) {
        running = true;
        lastTime = 0;
        frame = requestAnimationFrame(loop);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    const readPose = (index: number) => {
      const poses = isSmallViewport() ? SMALL_POSES : DESKTOP_POSES;
      return poses[clamp(index, 0, 3)];
    };

    function loop(now: number) {
      frame = 0;
      if (!running || disposed || !ready) return;
      const dt = Math.min(0.05, lastTime ? (now - lastTime) / 1000 : 0.016);
      lastTime = now;

      const scrollY = window.scrollY;
      let index = 0;
      if (scrollY >= sectionTops[3]) {
        index = 3;
      } else {
        for (let i = 0; i < 3; i += 1) {
          if (scrollY >= sectionTops[i] && scrollY < sectionTops[i + 1]) {
            index = i;
            break;
          }
        }
      }

      let k = 0;
      if (index < 3) {
        const span = sectionTops[index + 1] - sectionTops[index];
        if (span > 0) {
          const u = clamp((scrollY - sectionTops[index]) / span);
          k = easeInOutCubic(clamp((u - 0.02) / 0.56));
        }
      }

      const small = isSmallViewport();
      const from = small ? SMALL_POSES[0] : readPose(index);
      const to = small ? SMALL_POSES[0] : readPose(Math.min(index + 1, 3));
      const crossDip =
        !small && index >= 1 && index <= 2
          ? Math.sin(k * Math.PI) * 0.08
          : 0;
      const target = {
        x: from.x + (to.x - from.x) * (small ? 0 : k),
        y: from.y + (to.y - from.y) * (small ? 0 : k),
        h: (from.h + (to.h - from.h) * (small ? 0 : k)) * (1 - crossDip),
        roll: from.roll + (to.roll - from.roll) * (small ? 0 : k),
        pitch: from.pitch + (to.pitch - from.pitch) * (small ? 0 : k),
      };

      if (!small && scrollY > sectionTops[3]) {
        target.y -= (scrollY - sectionTops[3]) / window.innerHeight;
      }

      if (!reduceMotion) {
        const elapsed = Math.max(0, (now - introStartedAt) / 1000);
        const rise = easeOutCubic(clamp((elapsed - 0.3) / 0.75));
        target.y += (1 - rise) * 0.95;
      }

      if (!initialized) {
        display = { ...target };
        initialized = true;
      } else {
        const damp = 1 - Math.exp(-dt * 8.5);
        display.x += (target.x - display.x) * damp;
        display.y += (target.y - display.y) * damp;
        display.h += (target.h - display.h) * damp;
        display.roll += (target.roll - display.roll) * damp;
        display.pitch += (target.pitch - display.pitch) * damp;
      }

      place.scale.setScalar((display.h * vh) / jar.height);
      place.position.set(
        (display.x - 0.5) * vw,
        -(display.y - 0.5) * vh,
        0,
      );
      place.rotation.set(
        THREE.MathUtils.degToRad(display.pitch),
        0,
        THREE.MathUtils.degToRad(display.roll),
      );

      if (small) {
        if (!dragging && !reduceMotion) {
          spinYaw += dt * 0.45;
        }
      } else {
        const targetYaw = reduceMotion ? 0 : (index + k) * Math.PI * 2;
        const yawDamp = 1 - Math.exp(-dt * 5);
        spinYaw += (targetYaw - spinYaw) * yawDamp;
      }
      spin.rotation.y = spinYaw;

      jar.update(now);
      renderer.render(scene, camera);
      if (running && canvasVisible && !document.hidden) {
        frame = requestAnimationFrame(loop);
      } else {
        running = false;
      }
    }

    jar
      .load()
      .then(() => {
        if (disposed) return;
        spin.add(jar.group);
        spin.rotation.y = 0;
        ready = true;
        initialized = false;
        introStartedAt = performance.now();
        onReady();
        renderer.render(scene, camera);
        if (canvasVisible && !document.hidden) {
          running = true;
          lastTime = 0;
          frame = requestAnimationFrame(loop);
        }
      })
      .catch(() => {
        if (!disposed) onUnavailable();
      });

    return () => {
      disposed = true;
      running = false;
      if (frame) cancelAnimationFrame(frame);
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
      window.removeEventListener(SCENARIO_EVENT, onScenario);
      reducedQuery.removeEventListener("change", onReducedChange);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      jar.dispose();
      pmrem.dispose();
      environment.dispose();
      renderer.dispose();
    };
  }, [onReady, onUnavailable]);

  return <canvas ref={canvasRef} id="gl" aria-hidden="true" />;
}

