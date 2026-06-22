"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useApp, revealRef } from "@/lib/store";
import Plexus from "./Plexus";

// Dark palette for the loading screen — matches the rest of AK_OS (void black
// + amber/gold energy + bright ink text).
const INK = "#f4f6fb"; // bright primary text (load counter, narrator)
const SLATE = "#9aa3b5"; // dim secondary text / labels
const AMBER = "#ffb347"; // warm accent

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
  const [fast, setFast] = useState(false); // skip → quick fade, natural finish → slow fade
  const [black, setBlack] = useState(false); // veil the loading content to solid black first
  const skipped = useRef(false);

  // Phase 1 — load counter. Climbs 0 → 100 at a steady, linear rate: each tick
  // derives the percentage from real elapsed time (not random per-tick jumps),
  // so every number is seen counting up smoothly. Timer-driven (not rAF) so it
  // still advances if the page loads in a backgrounded tab.
  useEffect(() => {
    if (phase !== "load") return;
    const DURATION = 1600; // ms for the full 0 → 100 climb
    const start = performance.now();
    let advance: ReturnType<typeof setTimeout>;
    const id = setInterval(() => {
      const t = Math.min(1, (performance.now() - start) / DURATION);
      setPct(Math.round(t * 100));
      if (t >= 1) {
        clearInterval(id);
        advance = setTimeout(() => setPhase("boot"), 260);
      }
    }, 16);
    return () => {
      clearInterval(id);
      clearTimeout(advance);
    };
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
    // Cinematic two-stage outro:
    //  1) the loading content dissolves to a SOLID BLACK screen (~0.6s),
    //  2) holds on black for a beat,
    //  3) then the whole black panel slowly fades out to reveal the hero.
    setBlack(true);
    setTimeout(() => {
      setHide(true); // black done (~0.6s) + ~0.5s hold
      // Cue the hero: as the black veil starts lifting, the scattered gold
      // beads gather into the AK monogram — the assembly is seen, not hidden.
      revealRef.current = true;
    }, 1100);
    setTimeout(() => {
      setPhase("done");
      setBooted(true);
    }, 2800); // 1100 + 1.6s fade + buffer
  };

  const skip = () => {
    skipped.current = true;
    setFast(true);
    setHide(true);
    revealRef.current = true; // skip → let the AK gather right away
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
          transition={{ duration: fast ? 0.4 : 1.6, ease: "easeInOut" }}
          style={{ background: "#000" }}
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
                    textShadow: "0 0 44px rgba(255,179,71,0.4)",
                  }}
                >
                  {String(pct).padStart(3, "0")}
                  <span className="text-3xl md:text-4xl align-top ml-2" style={{ color: AMBER }}>
                    %
                  </span>
                </span>
                <div
                  className="mt-8 h-[2px] w-64 md:w-80 overflow-hidden rounded-full"
                  style={{ background: "rgba(255,255,255,0.08)" }}
                >
                  <div
                    className="h-full transition-all duration-150 rounded-full"
                    style={{
                      width: `${pct}%`,
                      background: "linear-gradient(90deg, #ffb347, #ffd27f)",
                      boxShadow: "0 0 14px rgba(255,179,71,0.8)",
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
                    <span style={{ color: AMBER }}>›</span>
                    <span>{l}</span>
                    <span className="ml-auto text-xs" style={{ color: "rgba(255,179,71,0.6)" }}>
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

          {/* Black veil: fades IN first (loading screen → solid black), then the
              whole panel fades OUT to reveal the hero. Sits above all content. */}
          <motion.div
            aria-hidden
            className="absolute inset-0"
            style={{ background: "#000", zIndex: 20, pointerEvents: "none" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: black ? 1 : 0 }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
