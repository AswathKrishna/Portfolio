"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { useApp, scrollRef, pointerRef, pointerVel, pointerActive } from "./store";

// ---------------------------------------------------------------------------
//  LENIS SMOOTH SCROLL → global scroll progress (0..1)
// ---------------------------------------------------------------------------
export function useLenisScroll() {
  const setScroll = useApp((s) => s.setScroll);
  const booted = useApp((s) => s.booted);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => 1 - Math.pow(1 - t, 3.2),
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.4,
    });

    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      scrollRef.current = p;
      setScroll(p);
    };
    lenis.on("scroll", onScroll);
    onScroll();

    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, [setScroll]);

  // Lock body scroll until booted
  useEffect(() => {
    document.body.style.overflow = booted ? "" : "hidden";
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
