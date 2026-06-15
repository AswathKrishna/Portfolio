"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useApp } from "@/lib/store";

const BOOT_LINES = [
  "MOUNTING NEURAL CORE",
  "CALIBRATING RENDER ENGINE",
  "LOADING ENGINEERING MEMORY",
  "ESTABLISHING DATA STREAMS",
];

const NARRATOR = "Every system begins with a single signal.";

export default function Boot() {
  const setBooted = useApp((s) => s.setBooted);
  const [phase, setPhase] = useState<"load" | "boot" | "narrate" | "done">("load");
  const [pct, setPct] = useState(0);
  const [lineIdx, setLineIdx] = useState(0);
  const [narr, setNarr] = useState("");
  const [hide, setHide] = useState(false);
  const skipped = useRef(false);

  // Phase 1 — load counter
  useEffect(() => {
    if (phase !== "load") return;
    let p = 0;
    const id = setInterval(() => {
      p += Math.random() * 9 + 3;
      if (p >= 100) {
        p = 100;
        clearInterval(id);
        setPct(100);
        setTimeout(() => setPhase("boot"), 260);
      } else {
        setPct(Math.floor(p));
      }
    }, 70);
    return () => clearInterval(id);
  }, [phase]);

  // Phase 2 — boot lines
  useEffect(() => {
    if (phase !== "boot") return;
    if (lineIdx >= BOOT_LINES.length) {
      const t = setTimeout(() => setPhase("narrate"), 320);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setLineIdx((i) => i + 1), 240);
    return () => clearTimeout(t);
  }, [phase, lineIdx]);

  // Phase 3 — narrator typing
  useEffect(() => {
    if (phase !== "narrate") return;
    if (narr.length < NARRATOR.length) {
      const t = setTimeout(() => setNarr(NARRATOR.slice(0, narr.length + 1)), 38);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => finish(), 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, narr]);

  const finish = () => {
    if (skipped.current) return;
    skipped.current = true;
    setHide(true);
    setTimeout(() => {
      setPhase("done");
      setBooted(true);
    }, 700);
  };

  const skip = () => {
    skipped.current = true;
    setHide(true);
    setTimeout(() => {
      setPhase("done");
      setBooted(true);
    }, 450);
  };

  if (phase === "done") return null;

  return (
    <AnimatePresence>
      {!hide && (
        <motion.div
          className="boot-screen"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          animate={{ opacity: hide ? 0 : 1 }}
          transition={{ duration: 0.6 }}
        >
          {/* scanline sweep */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              background:
                "repeating-linear-gradient(0deg, transparent, transparent 2px, #ffb347 3px, transparent 4px)",
            }}
          />

          <div className="relative w-full max-w-xl px-8">
            {/* header */}
            <div className="flex items-center justify-between mb-10">
              <span className="label">AK_OS v1.0</span>
              <button onClick={skip} className="label-dim hover:text-amber transition-colors interactive">
                SKIP &rsaquo;
              </button>
            </div>

            {phase === "load" && (
              <div>
                <div className="flex items-end justify-between">
                  <span className="font-mono text-7xl md:text-8xl text-ink-white tabular-nums">
                    {String(pct).padStart(3, "0")}
                  </span>
                  <span className="label-dim mb-3">%</span>
                </div>
                <div className="mt-6 h-px w-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-amber transition-all duration-150"
                    style={{ width: `${pct}%`, boxShadow: "0 0 12px #ffb347" }}
                  />
                </div>
                <div className="label-dim mt-4">INITIALIZING SYSTEM</div>
              </div>
            )}

            {(phase === "boot" || phase === "narrate") && (
              <div className="font-mono text-sm space-y-2 min-h-[180px]">
                {BOOT_LINES.slice(0, lineIdx).map((l, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-3 text-ink-dim"
                  >
                    <span className="text-amber">›</span>
                    <span>{l}</span>
                    <span className="ml-auto text-amber/70 text-xs">OK</span>
                  </motion.div>
                ))}

                {phase === "narrate" && (
                  <div className="pt-8">
                    <p className="text-ink-white text-base md:text-lg font-sans italic leading-relaxed">
                      {narr}
                      <span className="blink text-amber">▍</span>
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
