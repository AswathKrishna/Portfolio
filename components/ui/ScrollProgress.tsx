"use client";

import { useEffect, useRef } from "react";
import { scrollRef, useApp } from "@/lib/store";

/** Thin amber line at the top of the viewport — fills as user scrolls. */
export default function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  const booted = useApp((s) => s.booted);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      if (bar.current) {
        bar.current.style.transform = `scaleX(${scrollRef.current})`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // No scroll progress during the boot screen — scrolling is locked there.
  if (!booted) return null;

  return (
    <div
      ref={bar}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: "2px",
        background: "linear-gradient(90deg, #ffb347, #ffd27f)",
        transformOrigin: "left center",
        transform: "scaleX(0)",
        zIndex: 9998,
        pointerEvents: "none",
        boxShadow: "0 0 10px rgba(255,179,71,0.6)",
      }}
    />
  );
}
