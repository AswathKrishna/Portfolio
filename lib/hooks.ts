"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { useApp, scrollRef, pointerRef, pointerVel, pointerActive, regressRef } from "./store";
import { SECTION_COUNT } from "./data";

// ---------------------------------------------------------------------------
//  LENIS SMOOTH SCROLL → global scroll progress (0..1)
// ---------------------------------------------------------------------------
export function useLenisScroll() {
  const setScroll = useApp((s) => s.setScroll);
  const booted = useApp((s) => s.booted);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    // Always start a fresh load at the very top (loading screen → section 01).
    // Without this the browser restores the previous scroll position, so after
    // the boot screen the page resumes mid-experience.
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    const lenis = new Lenis({
      // A longer ease (duration) + gentler input multipliers make every gesture
      // a slow, deliberate glide rather than a flick that blasts to the end of
      // the experience. Paired with the longer per-section runway in globals.css
      // (.beat margin), one wheel/track-pad gesture now advances only a fraction
      // of the journey — slow to traverse, but still buttery (Lenis keeps
      // interpolating toward the target every frame, so it never feels notchy).
      duration: 1.35,
      easing: (t) => 1 - Math.pow(1 - t, 3.2),
      smoothWheel: true,
      wheelMultiplier: 0.6,
      touchMultiplier: 1.1,
    });
    lenisRef.current = lenis;
    lenis.scrollTo(0, { immediate: true });
    // Start locked: the boot screen owns the viewport, so wheel/touch input must
    // not advance the scene or scroll progress until the intro finishes. The
    // booted effect below flips this back on. (Lenis owns wheel/touch handling,
    // so `body { overflow: hidden }` alone wouldn't actually stop it.)
    lenis.stop();

    // Dev-only handle so the in-app preview can jump to a section without
    // simulating a long wheel scroll. Stripped from production builds.
    if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") {
      (window as unknown as { __lenis?: unknown }).__lenis = lenis;
    }

    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // Progress comes straight from Lenis (no document.scrollHeight read → no
    // forced reflow per scroll event). scrollRef is the hot, non-reactive value
    // the WebGL frame loop + scroll bar sample every frame; the zustand store is
    // only nudged when the dominant section index changes, so scrolling never
    // thrashes React. This is what keeps the scroll buttery instead of janky.
    let lastSection = -1;
    // The Tech Stack section (index 3) is dense with small type — keycap labels,
    // brand logos and the laptop "screen" — that only reads crisp at full DPR.
    const TECH_SECTION = 3;
    const onScroll = () => {
      const raw = lenis.progress;
      const p = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0;
      scrollRef.current = p;
      // Tell the WebGL loop we're scrolling → <AdaptiveDpr> renders at reduced
      // resolution for the next ~220ms (then restores). This trades a little
      // sharpness for a much higher frame-rate exactly while the camera flies —
      // EXCEPT around the Tech Stack section. Lenis momentum keeps this firing
      // for ~1-2s after a flick, so without the carve-out the MacBook's text +
      // logos stay blurry through the whole arrival glide and only "load in"
      // sharp once scrolling fully settles. That section is light (no particle
      // field), so we hold full DPR through it and it stays crisp while scrolling.
      const f = p * (SECTION_COUNT - 1);
      if (Math.abs(f - TECH_SECTION) >= 0.6) regressRef.current();
      const section = Math.round(f);
      if (section !== lastSection) {
        lastSection = section;
        setScroll(p);
      }
    };
    lenis.on("scroll", onScroll);
    setScroll(0);

    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [setScroll]);

  // Lock all scrolling until the boot sequence completes, then release it.
  useEffect(() => {
    const lenis = lenisRef.current;
    if (booted) {
      lenis?.start();
      document.body.style.overflow = "";
    } else {
      lenis?.stop();
      document.body.style.overflow = "hidden";
    }
  }, [booted]);
}

// ---------------------------------------------------------------------------
//  DEVICE QUALITY DETECTION
// ---------------------------------------------------------------------------
export function useDeviceQuality() {
  const setQuality = useApp((s) => s.setQuality);
  const setIsMobile = useApp((s) => s.setIsMobile);

  useEffect(() => {
    const ua = navigator.userAgent;
    const mobile =
      /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry/i.test(ua) ||
      (typeof window !== "undefined" && window.innerWidth < 768);
    setIsMobile(mobile);

    const cores = navigator.hardwareConcurrency || 4;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let tier: "high" | "mid" | "low" = "high";
    if (mobile || reduced) tier = "low";
    else if (cores <= 4 || mem <= 4) tier = "mid";

    // Probe for a working WebGL2 context; downgrade if absent
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      if (!gl) tier = "low";
    } catch {
      tier = "low";
    }

    setQuality(tier);
  }, [setQuality, setIsMobile]);
}

// ---------------------------------------------------------------------------
//  POINTER TRACKING → store + non-reactive refs (parallax / attraction)
// ---------------------------------------------------------------------------
export function usePointerTracking() {
  const setPointer = useApp((s) => s.setPointer);

  useEffect(() => {
    let last = { x: 0, y: 0 };
    let frame = 0;

    const onMove = (e: PointerEvent) => {
      pointerActive.current = true;
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -((e.clientY / window.innerHeight) * 2 - 1);
      pointerVel.current = { x: x - last.x, y: y - last.y };
      last = { x, y };
      pointerRef.current = { x, y };

      // Throttle the React store update to once per frame
      if (!frame) {
        frame = requestAnimationFrame(() => {
          setPointer(x, y);
          frame = 0;
        });
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [setPointer]);
}

// ---------------------------------------------------------------------------
//  Small util: smooth damping toward a target (frame-rate independent)
// ---------------------------------------------------------------------------
export function damp(current: number, target: number, lambda: number, dt: number) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}
