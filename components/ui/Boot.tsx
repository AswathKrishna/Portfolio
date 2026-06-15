"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useApp } from "@/lib/store";
import Plexus from "./Plexus";

// Light holographic palette for the loading screen
const INK = "#2b3140";
const SLATE = "#5a6376";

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
          style={{
            background:
              "radial-gradient(120% 120% at 50% 40%, #d2d6de 0%, #c3c8d1 55%, #aeb4c0 100%)",
          }}
        >
          {/* wireframe network backdrop */}
          <Plexus />

          {/* top status bar */}
          <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-6 md:px-10 py-6 z-10">
            <span
              className="font-mono text-[0.7rem] tracking-[0.32em] uppercase"
              style={{ color: SLATE }}
            >
              AK_OS v1.0
            </span>
            <button
              onClick={skip}
              className="font-mono text-[0.68rem] tracking-[0.28em] uppercase transition-colors interactive"
              style={{ color: SLATE }}
            >
              SKIP &rsaquo;
            </button>
          </div>

          <div className="relative z-10 w-full max-w-xl px-8 text-center">
            {phase === "load" && (
              <div className="flex flex-col items-center">
                <span
                  className="font-mono text-7xl md:text-9xl tabular-nums leading-none"
                  style={{
                    color: INK,
                    textShadow: "0 0 40px rgba(255,255,255,0.7)",
                  }}
                >
                  {String(pct).padStart(3, "0")}
                  <span className="text-3xl md:text-4xl align-top ml-2" style={{ color: SLATE }}>
                    %
                  </span>
                </span>
                <div
                  className="mt-8 h-[2px] w-64 md:w-80 overflow-hidden rounded-full"
                  style={{ background: "rgba(43,49,64,0.12)" }}
                >
                  <div
                    className="h-full transition-all duration-150 rounded-full"
                    style={{
                      width: `${pct}%`,
                      background: "#ffffff",
                      boxShadow: "0 0 14px rgba(255,255,255,0.9)",
                    }}
                  />
                </div>
                <div
                  className="font-mono text-[0.68rem] tracking-[0.32em] uppercase mt-5"
                  style={{ color: SLATE }}
                >
                  INITIALIZING SYSTEM
                </div>
              </div>
            )}

            {(phase === "boot" || phase === "narrate") && (
              <div className="font-mono text-sm space-y-2 min-h-[180px] max-w-md mx-auto text-left">
                {BOOT_LINES.slice(0, lineIdx).map((l, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-3"
                    style={{ color: SLATE }}
                  >
                    <span style={{ color: INK }}>›</span>
                    <span>{l}</span>
                    <span className="ml-auto text-xs" style={{ color: "rgba(43,49,64,0.55)" }}>
                      OK
                    </span>
                  </motion.div>
                ))}

                {phase === "narrate" && (
                  <div className="pt-8 text-center">
                    <p
                      className="text-base md:text-lg font-sans italic leading-relaxed"
                      style={{ color: INK }}
                    >
                      {narr}
                      <span className="blink" style={{ color: INK }}>
                        ▍
                      </span>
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
