// ============================================================================
//  AK_OS — GLOBAL STATE
//  Bridges the DOM scroll (Lenis) with the fixed WebGL scene.
// ============================================================================

import { create } from "zustand";
import { SECTION_COUNT } from "./data";

type Quality = "high" | "mid" | "low";

interface AppState {
  // Boot / intro
  booted: boolean;
  setBooted: (v: boolean) => void;

  // Scroll progress, 0..1 across the whole page
  scroll: number;
  setScroll: (v: number) => void;

  // Current dominant section index (0..SECTION_COUNT-1), derived from scroll
  section: number;
  setSection: (i: number) => void;

  // Normalised pointer, -1..1 (used for parallax / cursor attraction in 3D)
  pointer: { x: number; y: number };
  setPointer: (x: number, y: number) => void;

  // Quality tier
  quality: Quality;
  setQuality: (q: Quality) => void;
  isMobile: boolean;
  setIsMobile: (v: boolean) => void;

  // Audio
  audioOn: boolean;
  toggleAudio: () => void;

  // Project deep-dive overlay (null = closed)
  openProject: string | null;
  setOpenProject: (id: string | null) => void;

  // Custom-cursor hover state
  cursorHover: boolean;
  setCursorHover: (v: boolean) => void;
}

export const useApp = create<AppState>((set) => ({
  booted: false,
  setBooted: (v) => set({ booted: v }),

  scroll: 0,
  setScroll: (v) => {
    const section = Math.round(v * (SECTION_COUNT - 1));
    set({ scroll: v, section });
  },

  section: 0,
  setSection: (i) => set({ section: i }),

  pointer: { x: 0, y: 0 },
  setPointer: (x, y) => set({ pointer: { x, y } }),

  quality: "high",
  setQuality: (q) => set({ quality: q }),
  isMobile: false,
  setIsMobile: (v) => set({ isMobile: v }),

  audioOn: false,
  toggleAudio: () => set((s) => ({ audioOn: !s.audioOn })),

  openProject: null,
  setOpenProject: (id) => set({ openProject: id }),

  cursorHover: false,
  setCursorHover: (v) => set({ cursorHover: v }),
}));

// Non-reactive scroll mirror for use inside the r3f frame loop without
// triggering React re-renders. Updated alongside the store.
export const scrollRef = { current: 0 };
export const pointerRef = { current: { x: 0, y: 0 } };
export const pointerVel = { current: { x: 0, y: 0 } };
// True once the user has actually moved the pointer — lets effects avoid
// reacting to the default (0,0) origin (which sits dead-center on the AK).
export const pointerActive = { current: false };
