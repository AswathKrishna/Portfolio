// ============================================================================
//  AK_OS — SPATIAL LAYOUT
//  One coordinate system shared by the camera rig and every scene object.
//  The camera flies along -Z, diving deeper through fog into each section.
// ============================================================================

import { SECTION_COUNT } from "./data";

export type Vec3 = [number, number, number];

// World-space anchor (center) of each section's 3D content.
export const ANCHORS: Vec3[] = [
  [0, 0, 0], // 0 identity core (AK sculpture at origin)
  [0, 0, -28], // 1 system profile monolith
  [0, 0, -58], // 2 engineering journey
  [0, 0, -92], // 3 project universe
  [0, 0, -126], // 4 tech matrix (neural web)
  [0, 0, -158], // 5 knowledge archive
  [0, 0, -188], // 6 mission control
];

// Camera keyframes: where the camera sits + where it looks, per section.
// Section 0→1 deliberately passes the camera THROUGH the AK at origin
// (the signature "fly through AK" moment).
export const CAM_POS: Vec3[] = [
  [0, 0.4, 9.5], // 0
  [3.4, 0.7, -18], // 1  (now past the AK)
  [-4.2, 1.3, -46], // 2  (weaving through monuments)
  [0, 0.9, -80], // 3
  [4.2, -0.5, -116], // 4
  [-3.6, 1.6, -146], // 5
  [0, 0.3, -176], // 6
];

export const CAM_LOOK: Vec3[] = [
  [0.5, 0.3, 0],
  [0.4, 0.2, -27],
  [0, 0.1, -57],
  [0, 0, -91],
  [0, 0, -126],
  [0, 0.5, -157],
  [0, 0, -187],
];

// Smoothstep
export function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpVec(a: Vec3, b: Vec3, t: number): Vec3 {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

// Given global scroll 0..1, return interpolated camera pos + look.
// Writes into module-level scratch arrays so the per-frame camera rig does
// ZERO allocation — no GC hitches / micro-stutter while scrolling.
const _pos: Vec3 = [0, 0, 0];
const _look: Vec3 = [0, 0, 0];
const _camOut = { pos: _pos, look: _look };
export function cameraAt(scroll: number): { pos: Vec3; look: Vec3 } {
  const f = scroll * (SECTION_COUNT - 1);
  const i = Math.min(SECTION_COUNT - 2, Math.floor(f));
  const t = smoothstep(0, 1, f - i);
  const a = CAM_POS[i];
  const b = CAM_POS[i + 1];
  const la = CAM_LOOK[i];
  const lb = CAM_LOOK[i + 1];
  _pos[0] = a[0] + (b[0] - a[0]) * t;
  _pos[1] = a[1] + (b[1] - a[1]) * t;
  _pos[2] = a[2] + (b[2] - a[2]) * t;
  _look[0] = la[0] + (lb[0] - la[0]) * t;
  _look[1] = la[1] + (lb[1] - la[1]) * t;
  _look[2] = la[2] + (lb[2] - la[2]) * t;
  return _camOut;
}

// Local 0..1 progress for a given section, plus a -1..1 "centeredness"
// where 0 means the camera is exactly at that section.
export function sectionProgress(scroll: number, index: number) {
  const f = scroll * (SECTION_COUNT - 1);
  const dist = f - index; // negative before, positive after
  // visibility window of +-1.1 sections
  const visible = Math.abs(dist) < 1.25;
  // local enter progress 0..1 as camera approaches and passes
  const enter = smoothstep(-1.1, -0.15, dist);
  const exit = 1 - smoothstep(0.15, 1.1, dist);
  return { dist, visible, enter, exit, focus: enter * exit };
}
