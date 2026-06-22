// ============================================================================
//  AK_OS — SPATIAL LAYOUT
//  One coordinate system shared by the camera rig and every scene object.
//  The camera flies along -Z, diving deeper through fog into each section.
// ============================================================================

import { SECTION_COUNT } from "./data";

export type Vec3 = [number, number, number];

// World-space anchor (center) of each section's 3D content.
// Spaced ~64 units apart — a long, deliberate fly-through corridor between
// sections so the camera travel between panels reads as a real journey through
// space, not a quick hop. Paired with the large .beat runway in globals.css.
export const ANCHORS: Vec3[] = [
  [0, 0, 0], // 0 identity core (AK sculpture at origin)
  [0, 0, -64], // 1 engineering journey
  [0, 0, -128], // 2 project universe
  [0, 0, -192], // 3 tech matrix (MacBook)
  [0, 0, -256], // 4 mission control
];

// World-space home (visual centre) of the floating astronaut in the projects
// section. Single source of truth: FloatingAstronaut derives its local base from
// this. He sits centre-left of the cards; on the projects→matrix leg he slides
// further LEFT out of frame while the camera sweeps in and turns right past him
// (FloatingAstronaut drives the slide; the camera curve lives below).
export const ASTRONAUT_HOME: Vec3 = [-3.4, 0.1, -122];

// Camera keyframes: where the camera sits + where it looks, per section.
// Section 0→1 deliberately passes the camera THROUGH the AK at origin
// (the signature "fly through AK" moment).
// Camera Z trails each anchor by a constant ~12-unit standoff so every section
// keeps identical framing — only the empty corridor between anchors grows.
export const CAM_POS: Vec3[] = [
  [0, 0.4, 9.5], // 0
  [-4.2, 1.1, -52], // 1  (past the AK, weaving left)
  [0, 0.9, -116], // 2  (centered on the project grid)
  [0, 0.4, -178], // 3  (head-on + slightly above the floating MacBook)
  [0, 7, -236], // 4  (mission control — risen HIGH after the upward swoop)
];

export const CAM_LOOK: Vec3[] = [
  [0.5, 0.3, 0],
  [1.5, 0.1, -62], // looks toward the journey content + moon on the right
  [0, 0, -127],
  [0, -1.25, -192], // look down at the lowered MacBook
  // 4  (mission control — gaze tilted UP onto the open starfield. Leg 3 builds
  //     its gaze procedurally from camera position + direction, so this point is
  //     only the documented final resting aim, not used by the interpolation.)
  [0, 33, -258],
];

// The AK monogram sits off-centre at world (3.0, 0.7, 0); its visual gap
// between the A and the K is at its centre. We want the section 0→1 dive to
// punch straight through that gap no matter what. A plain straight lerp from
// CAM_POS[0] to CAM_POS[1] misses it by ~3.6 units (it skims past on the left),
// so leg 0 is a quadratic Bézier instead. The control point below is SOLVED so
// the curve passes exactly through the gap at t = AK_GAP_T (just as the camera
// reaches the monogram's z-plane), then continues out to the journey keyframe.
const AK_GAP: Vec3 = [3.0, 0.7, 0.0];
const AK_GAP_T = 0.35; // Bézier parameter at which the camera hits the gap
const LEG0_CTRL: Vec3 = ((): Vec3 => {
  const tm = AK_GAP_T;
  const w0 = (1 - tm) * (1 - tm);
  const w2 = tm * tm;
  const wc = 2 * tm * (1 - tm);
  const p0 = CAM_POS[0];
  const p1 = CAM_POS[1];
  // C = (gap − w0·P0 − w2·P1) / wc  → quadratic Bézier passes through the gap
  return [
    (AK_GAP[0] - w0 * p0[0] - w2 * p1[0]) / wc,
    (AK_GAP[1] - w0 * p0[1] - w2 * p1[1]) / wc,
    (AK_GAP[2] - w0 * p0[2] - w2 * p1[2]) / wc,
  ];
})();

// Leg 2 (projects → tech matrix): the camera dives in and then TURNS RIGHT —
// the same two-beat move as the finale (dive in, then swoop), but yawing right
// instead of rising up. It no longer flies THROUGH the astronaut; he slides left
// out of the path (FloatingAstronaut) while the camera bows gently right. The
// position bow below sets the rightward travel; the gaze does the actual turn.
const LEG2_CTRL: Vec3 = [3.2, 0.6, -150];
// How far right the gaze sweeps mid-leg (world units). Peaks ~t0.6, then eases
// back to the forward matrix framing by the end so the finale leg stays seamless.
const LEG2_RIGHT_SWEEP = 16;

// Leg 3 (tech matrix → mission control FINALE): control point that pulls the
// camera FORWARD and LOW first — the inward dive — before the quadratic curve
// lifts it up to the high finale keyframe. Reads as "dive in, THEN swoop up".
const LEG3_CTRL: Vec3 = [0, -1.5, -240];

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

  if (i === 3) {
    // FINALE leg (tech matrix → mission control) — a cinematic two-beat move.
    //  Beat 1, DIVE IN: a quadratic Bézier a → LEG3_CTRL → b carries the camera
    //    forward + low (LEG3_CTRL is deep and below the runway) with the gaze
    //    held level/forward, continuing the inward corridor feel.
    //  Beat 2, SWOOP UP: over the back ~60% the curve lifts the camera to the
    //    high keyframe (b.y ≈ 7) while the gaze pitches up to ≈50° onto the open
    //    starfield. The gaze is built as position + a blended DIRECTION (not a
    //    fixed look-point) so the fast rise can never make the camera glance
    //    backward, no matter how steep the climb.
    const mt = 1 - t;
    const w0 = mt * mt;
    const w1 = 2 * mt * t;
    const w2 = t * t;
    _pos[0] = w0 * a[0] + w1 * LEG3_CTRL[0] + w2 * b[0];
    _pos[1] = w0 * a[1] + w1 * LEG3_CTRL[1] + w2 * b[1];
    _pos[2] = w0 * a[2] + w1 * LEG3_CTRL[2] + w2 * b[2];
    // gaze pitch: held forward (a touch down) through the dive, then easing
    // skyward over the back 60% of the leg.
    const up = smoothstep(0, 1, Math.max(0, (t - 0.4) / 0.6));
    const dirY = -0.12 + (1.2 - -0.12) * up; // ends ≈ atan(1.2) ≈ 50° up
    const D = 22; // gaze reach
    _look[0] = _pos[0];
    _look[1] = _pos[1] + dirY * D;
    _look[2] = _pos[2] - 1.0 * D;
    return _camOut;
  }

  if (i === 0) {
    // Leg 0: quadratic Bézier a → LEG0_CTRL → b so the camera arcs THROUGH the
    // AK gap (it reaches AK_GAP at t≈0.35) instead of skimming past it.
    const mt = 1 - t;
    const w0 = mt * mt;
    const w1 = 2 * mt * t;
    const w2 = t * t;
    _pos[0] = w0 * a[0] + w1 * LEG0_CTRL[0] + w2 * b[0];
    _pos[1] = w0 * a[1] + w1 * LEG0_CTRL[1] + w2 * b[1];
    _pos[2] = w0 * a[2] + w1 * LEG0_CTRL[2] + w2 * b[2];
  } else if (i === 2) {
    // Leg 2: quadratic Bézier a → LEG2_CTRL → b that bows the camera gently to
    // the RIGHT as it dives in — sweeping clear of the astronaut (who slides
    // left) instead of piercing him. The gaze turn is applied below.
    const mt = 1 - t;
    const w0 = mt * mt;
    const w1 = 2 * mt * t;
    const w2 = t * t;
    _pos[0] = w0 * a[0] + w1 * LEG2_CTRL[0] + w2 * b[0];
    _pos[1] = w0 * a[1] + w1 * LEG2_CTRL[1] + w2 * b[1];
    _pos[2] = w0 * a[2] + w1 * LEG2_CTRL[2] + w2 * b[2];
  } else {
    _pos[0] = a[0] + (b[0] - a[0]) * t;
    _pos[1] = a[1] + (b[1] - a[1]) * t;
    _pos[2] = a[2] + (b[2] - a[2]) * t;
  }
  _look[0] = la[0] + (lb[0] - la[0]) * t;
  _look[1] = la[1] + (lb[1] - la[1]) * t;
  _look[2] = la[2] + (lb[2] - la[2]) * t;

  if (i === 2) {
    // TURN RIGHT flourish: after diving in, the gaze yaws to the right (peaks
    // ~t0.6), sweeping past where the astronaut was (he's sliding left) before
    // easing back to the forward matrix framing by t→1 — so it lands seamlessly
    // on CAM_LOOK[3] and the finale leg continues without a snap.
    const turn = Math.sin(Math.PI * smoothstep(0.12, 1, t));
    _look[0] += turn * LEG2_RIGHT_SWEEP;
  }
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
