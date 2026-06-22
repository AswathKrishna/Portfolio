"use client";

// ============================================================================
//  TECH STACK — centred heading for section 04.
//  A fixed, top-centre title that fades in only once the camera is inside the
//  Tech Stack section and fades back out on the way to the next one. Driven off
//  the hot scrollRef (per-frame, no React re-render) so it tracks the fly-in
//  smoothly and never paints before the section arrives.
// ============================================================================

import { useEffect, useRef } from "react";
import { scrollRef } from "@/lib/store";
import { sectionProgress, smoothstep } from "@/lib/layout";

const SECTION_INDEX = 3;

export default function TechStackTitle() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const { dist } = sectionProgress(scrollRef.current, SECTION_INDEX);
      // Late + slow fade-in (hidden through the approach, eases to full at the
      // centre), then a quick fade-out right after centre so it doesn't linger
      // once we've passed the MacBook.
      const a = smoothstep(-0.35, 0.08, dist) * (1 - smoothstep(0.05, 0.26, dist));
      const el = ref.current;
      if (el) {
        el.style.opacity = String(a);
        // vertical-centre on the right edge + a gentle slide-in from the right
        el.style.transform = `translateY(-50%) translateX(${(1 - a) * 28}px)`;
        el.style.visibility = a < 0.01 ? "hidden" : "visible";
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={ref} className="kbd3d-title" aria-hidden style={{ opacity: 0, visibility: "hidden" }}>
      <div className="kbd3d-title__eyebrow">/ 04 · TECH MATRIX</div>
      <h2 className="kbd3d-title__h">Tech Stack</h2>
    </div>
  );
}
