"use client";

import { useEffect, useRef } from "react";
import { useApp } from "@/lib/store";

export default function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const hover = useApp((s) => s.cursorHover);
  const target = useRef({ x: 0, y: 0 });
  const ringPos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    // skip on touch / coarse pointers
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const onMove = (e: PointerEvent) => {
      target.current.x = e.clientX;
      target.current.y = e.clientY;
      if (dot.current) {
        dot.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    let prev = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;
      // Frame-rate-independent follow — snappy yet smooth on any refresh rate.
      const k = 1 - Math.exp(-32 * dt);
      ringPos.current.x += (target.current.x - ringPos.current.x) * k;
      ringPos.current.y += (target.current.y - ringPos.current.y) * k;
      if (ring.current) {
        ring.current.style.transform = `translate3d(${ringPos.current.x}px, ${ringPos.current.y}px, 0) translate(-50%, -50%)`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div ref={ring} className={`cursor-ring ${hover ? "hover" : ""}`} />
      <div ref={dot} className="cursor-dot" />
    </>
  );
}
