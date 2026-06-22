// ============================================================================
//  AK_OS — DESIGN TOKENS
//  Storm Graphite world · warm amber/gold energy · obsidian + chrome surfaces
// ============================================================================

export const COLORS = {
  // Deep storm-graphite atmosphere
  void: "#05060a",
  graphite: "#0a0d14",
  graphite2: "#11151f",
  fog: "#0d1019",

  // Surfaces
  obsidian: "#070910",
  chrome: "#c8d0dc",
  silver: "#8b94a6",

  // Warm amber / gold energy (primary accent)
  amber: "#ffb347",
  amberBright: "#ffc46b",
  amberDeep: "#e0892a",
  gold: "#ffd27f",

  // Cool counter-accent (used sparingly for contrast)
  ice: "#7fd1ff",

  // Text
  white: "#f4f6fb",
  textDim: "#9aa3b5",
  textMute: "#5b6478",
} as const;

// Three.js-friendly numeric colors
export const HEX = {
  amber: 0xffb347,
  amberBright: 0xffc46b,
  amberDeep: 0xe0892a,
  gold: 0xffd27f,
  ice: 0x7fd1ff,
  chrome: 0xc8d0dc,
  void: 0x05060a,
  fog: 0x0d1019,
  white: 0xf4f6fb,
} as const;

export const FOG = {
  color: 0x080a11,
  near: 6,
  far: 42,
} as const;

// Quality tiers — auto-selected from device capability
export interface QualitySettings {
  dpr: [number, number];
  particles: number; // ambient particle count
  akParticles: number; // identity sculpture particle count
  bloom: boolean;
  godRays: boolean;
  grain: boolean;
  chromatic: boolean;
  shadows: boolean;
}

export const QUALITY: Record<"high" | "mid" | "low", QualitySettings> = {
  high: {
    dpr: [1, 2],
    particles: 620,
    akParticles: 9000,
    bloom: true,
    godRays: true,
    grain: true,
    chromatic: true,
    shadows: true,
  },
  mid: {
    dpr: [1, 1.5],
    particles: 330,
    akParticles: 5000,
    bloom: true,
    godRays: false,
    grain: true,
    chromatic: true,
    shadows: false,
  },
  low: {
    dpr: [1, 1.25],
    particles: 150,
    akParticles: 2200,
    bloom: true,
    godRays: false,
    grain: false,
    chromatic: false,
    shadows: false,
  },
};
