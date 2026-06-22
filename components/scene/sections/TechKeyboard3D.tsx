"use client";

// ============================================================================
//  TECH STACK — FLOATING MACBOOK PRO (section index 3)
//  A procedural MacBook Pro drifting in space. The lid is shut as you approach
//  and swings wide open as you scroll in, baring a clean 6×4 grid of colourful
//  tech keycaps (no Mac filler keys — only the stack). Pressing a key fires a
//  mechanical click and prints that tech's blurb on the screen. The laptop can
//  be grabbed and flung — it springs back to its mark, like the astronaut.
// ============================================================================

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { scrollRef, useApp } from "@/lib/store";
import { ANCHORS, sectionProgress } from "@/lib/layout";
import { SKILLS, type Skill } from "@/lib/data";
import { TECH_ICONS } from "@/lib/techIcons";
import { getAudio } from "@/lib/audio";

const SECTION_INDEX = 3;
const ANCHOR = new THREE.Vector3(...ANCHORS[SECTION_INDEX]);

// ---- units -----------------------------------------------------------------
const U = 0.94; // square keycap footprint (world)
const GAP = 0.13; // gap between columns (world)
const ROW_GAP = 0.28; // larger gap between rows (more breathing room front-to-back)
const KEY_H = 0.22; // keycap thickness — chunky, reads from above
const COLS = 8; // grid columns
const BODY_H = 0.36; // base slab thickness
const LID_T = 0.14; // lid thickness

// ---- colour helpers --------------------------------------------------------
function lumOf(hex: string) {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function capColorOf(hex: string) {
  return lumOf(hex) < 0.05 ? "#23272f" : hex;
}

// Punch up a brand colour for the keycap face: more saturation + lightness so
// the caps read bright and vivid (e.g. Node → brighter light-green, JS → brighter
// yellow). Near-black brand caps (#23272f) are left dark on purpose.
function vividCap(hex: string) {
  const base = capColorOf(hex);
  if (base === "#23272f") return base;
  const h2 = base.replace("#", "");
  let r = parseInt(h2.slice(0, 2), 16) / 255;
  let g = parseInt(h2.slice(2, 4), 16) / 255;
  let b = parseInt(h2.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0, s = 0;
  let l = (max + min) / 2;
  if (d > 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  s = Math.min(1, s * 1.18 + 0.07);
  l = l < 0.5 ? Math.min(0.66, l + 0.12) : Math.min(0.74, l + 0.05);
  const hue2 = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  if (s === 0) { r = g = b = l; }
  else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2(p, q, h + 1 / 3);
    g = hue2(p, q, h);
    b = hue2(p, q, h - 1 / 3);
  }
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n * 255))).toString(16).padStart(2, "0");
  return "#" + c(r) + c(g) + c(b);
}

// ---- keycap textures (cached) ----------------------------------------------
const techTexCache = new Map<string, THREE.CanvasTexture>();
function techTexture(icon: string, label: string): THREE.CanvasTexture | null {
  const cached = techTexCache.get(icon);
  if (cached) return cached;
  const ic = TECH_ICONS[icon];
  if (!ic || typeof document === "undefined") return null;
  const S = 256;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const cap = capColorOf(ic.hex);
  // every logo + label renders white so they all glow uniformly (Bloom on the
  // white halo), regardless of how light or dark the keycap colour is.
  const ink = "#ffffff";
  const logoPx = 124;
  // white halo behind the logo + label so ONLY the logo glows (Bloom picks up
  // the bright halo regardless of the cap colour); the ink fill stays readable.
  ctx.save();
  ctx.translate((S - logoPx) / 2, 38);
  ctx.scale(logoPx / 24, logoPx / 24);
  ctx.shadowColor = "rgba(255,255,255,0.6)";
  ctx.shadowBlur = 1.3;
  ctx.fillStyle = ink;
  ctx.fill(new Path2D(ic.path));
  ctx.restore();
  const text = label.toUpperCase();
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let font = 36;
  do {
    ctx.font = `600 ${font}px ui-monospace, "JetBrains Mono", monospace`;
    if (ctx.measureText(text).width <= S - 28) break;
    font -= 2;
  } while (font > 14);
  ctx.shadowColor = "rgba(255,255,255,0.55)";
  ctx.shadowBlur = 5;
  ctx.fillText(text, S / 2, 210);
  ctx.shadowBlur = 0;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  techTexCache.set(icon, tex);
  return tex;
}

// ---- key layout — pure tech grid -------------------------------------------
interface PlacedKey {
  x: number;
  z: number;
  w: number; // world
  d: number; // world depth
  tech: number; // index into SKILLS
}

// 6 columns × N rows of the tech stack, ordered by category. Row 0 sits at the
// BACK (by the hinge); the final row sits nearest the viewer. A short last row
// is centred so the block always reads as a tidy rectangle.
function buildLayout() {
  const n = SKILLS.length;
  const rows = Math.ceil(n / COLS);
  const deckW = COLS * U + (COLS - 1) * GAP;
  const deckD = rows * U + (rows - 1) * ROW_GAP;
  const z0 = -deckD / 2 + U / 2;

  const keys: PlacedKey[] = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / COLS);
    const c = i % COLS;
    const rowCount = Math.min(COLS, n - r * COLS);
    const rowW = rowCount * U + (rowCount - 1) * GAP;
    const x = -rowW / 2 + U / 2 + c * (U + GAP);
    const z = z0 + r * (U + ROW_GAP);
    keys.push({ x, z, w: U, d: U, tech: i });
  }
  return { keys, deckW, deckD };
}

const LAYOUT = buildLayout();
const SIDE_MARGIN = 0.85; // aluminium border left/right of the keys
const BACK_MARGIN = 0.55; // gap from the back row to the hinge
const PALM_DEPTH = LAYOUT.deckD * 0.42; // palmrest in front of the keys
const FRONT_MARGIN = 0.5; // front lip
const BODY_W = LAYOUT.deckW + SIDE_MARGIN * 2;
const BODY_D = BACK_MARGIN + LAYOUT.deckD + PALM_DEPTH + FRONT_MARGIN;
// key block sits toward the BACK; the palmrest fills the front
const KEYS_DZ = -BODY_D / 2 + BACK_MARGIN + LAYOUT.deckD / 2;
const DECK_TOP = BODY_H / 2; // y of base top surface
const HINGE_Y = DECK_TOP + KEY_H + 0.04;
const LID_CLOSED = 0.0;
const LID_OPEN = -1.83; // ≈105° — open laptop angle, leaning slightly back
const REST_Y = -3.85; // resting height — sits low in frame so the deck reads from above
const SINK = 9; // how far the laptop drops away as you scroll to the next section
const LAPTOP_SCALE = 1.06; // overall size when parked in-section (smaller, calmer)

// ---------------------------------------------------------------------------
//  TECH KEYCAP — colourful, clickable, with its own press / hover spring
// ---------------------------------------------------------------------------
function TechKey({
  k,
  skill,
  selected,
  onSelect,
}: {
  k: PlacedKey;
  skill: Skill;
  selected: boolean;
  onSelect: (i: number) => void;
}) {
  const grp = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const hover = useRef(false);
  const press = useRef(0);
  const setCursorHover = useApp((s) => s.setCursorHover);
  const tex = useMemo(() => techTexture(skill.icon, skill.name), [skill.icon, skill.name]);
  const color = vividCap(TECH_ICONS[skill.icon]?.hex ?? "#7a8294");

  const down = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    press.current = 1;
    getAudio().keyClick(true);
    onSelect(k.tech);
  };
  const up = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    getAudio().keyClick(false);
  };
  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hover.current = true;
    setCursorHover(true);
  };
  const out = () => {
    hover.current = false;
    setCursorHover(false);
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    press.current *= Math.max(0, 1 - dt * 9);
    if (grp.current) {
      const lift = (hover.current ? 0.06 : 0) + (selected ? 0.05 : 0);
      const targetY = DECK_TOP + lift - press.current * 0.14;
      grp.current.position.y += (targetY - grp.current.position.y) * (1 - Math.exp(-22 * dt));
    }
    if (mat.current) {
      const t = selected ? 0.5 : hover.current ? 0.34 : 0.2;
      mat.current.emissiveIntensity += (t - mat.current.emissiveIntensity) * (1 - Math.exp(-12 * dt));
    }
  });

  return (
    <group position={[k.x, 0, k.z]}>
      <group ref={grp} position={[0, DECK_TOP, 0]}>
        <RoundedBox
          args={[k.w, KEY_H, k.d]}
          radius={0.05}
          smoothness={3}
          onPointerDown={down}
          onPointerUp={up}
          onPointerOver={over}
          onPointerOut={out}
        >
          <meshStandardMaterial
            ref={mat}
            color={color}
            emissive={color}
            emissiveIntensity={0.2}
            roughness={0.36}
            metalness={0.12}
            transparent
          />
        </RoundedBox>
        {tex && (
          <mesh position={[0, KEY_H / 2 + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
            <planeGeometry args={[k.w * 0.94, k.d * 0.94]} />
            <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        )}
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------
//  SCREEN — a canvas-texture "display" that prints the selected tech.
// ---------------------------------------------------------------------------
function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  const words = text.split(" ");
  let line = "";
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y);
      line = w;
      y += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
  return y;
}

// rounded-rect path (no ctx.roundRect dependency)
function rrPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
// soft radial glow fill (rgb = "r,g,b")
function radialGlow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}
function useScreenTexture(selected: number | null) {
  const tex = useMemo(() => {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    // 4K-class panel, matched to the screen-plane aspect so nothing stretches
    const aspect = (BODY_W * 0.93) / (BODY_D * 0.88);
    c.height = 2160;
    c.width = Math.round(2160 * aspect);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    // crisp, no mipmaps (avoids NPOT incompleteness on the non-pow2 panel)
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    return t;
  }, []);

  useEffect(() => {
    if (!tex) return;
    const c = tex.image as HTMLCanvasElement;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const W = c.width,
      H = c.height;
    // res-independent unit (canvas matches the screen-plane aspect)
    const u = H / 1000;
    ctx.clearRect(0, 0, W, H);

    // rounded screen mask — corners fall away to the black bezel like a real panel
    rrPath(ctx, 0, 0, W, H, 30 * u);
    ctx.save();
    ctx.clip();

    // --- wallpaper: deep-space gradient + soft aurora glows ---
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0c1320");
    g.addColorStop(0.55, "#070b13");
    g.addColorStop(1, "#04060a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    radialGlow(ctx, W * 0.82, H * 0.15, 560 * u, "255,179,71", 0.18);
    radialGlow(ctx, W * 0.12, H * 0.92, 640 * u, "80,150,255", 0.12);
    radialGlow(ctx, W * 0.5, H * 0.55, 720 * u, "120,90,200", 0.05);

    // --- title bar spans the full panel (the app fills the whole screen) ---
    const tb = 80 * u;
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.fillRect(0, 0, W, tb);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(0, tb - 1.5 * u, W, 1.5 * u);
    const dotY = tb / 2;
    ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => {
      ctx.beginPath();
      ctx.fillStyle = col;
      ctx.arc(56 * u + i * 42 * u, dotY, 11 * u, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.textAlign = "center";
    ctx.font = `500 ${24 * u}px ui-monospace, monospace`;
    ctx.fillText("tech-stack — zsh", W / 2, dotY + 2 * u);

    // --- content (edge-to-edge, padded) ---
    const px = 92 * u;
    const footY = H - 72 * u;
    let py = tb + 160 * u;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    if (selected == null) {
      ctx.fillStyle = "rgba(255,179,71,0.9)";
      ctx.font = `600 ${32 * u}px ui-monospace, monospace`;
      ctx.fillText("~/portfolio · tech.stack", px, py);
      py += 168 * u;
      ctx.fillStyle = "#f4f6fb";
      ctx.font = `700 ${130 * u}px ui-monospace, "JetBrains Mono", monospace`;
      ctx.fillText("Tech Stack", px, py);
      py += 96 * u;
      ctx.fillStyle = "#9aa3b5";
      ctx.font = `400 ${50 * u}px ui-monospace, monospace`;
      ctx.fillText("Press a key to explore", px, py);
      py += 76 * u;
      ctx.fillStyle = "rgba(255,179,71,0.95)";
      ctx.fillText("the tools I build with ▌", px, py);
      ctx.fillStyle = "rgba(244,246,251,0.32)";
      ctx.font = `400 ${34 * u}px ui-monospace, monospace`;
      ctx.fillText(`${SKILLS.length} technologies · click any coloured key`, px, footY);
    } else {
      const sk = SKILLS[selected];
      const hex = TECH_ICONS[sk.icon]?.hex ?? "#ffb347";
      const accent = lumOf(hex) < 0.22 ? "#cfd6e2" : hex;
      ctx.fillStyle = accent;
      ctx.font = `600 ${36 * u}px ui-monospace, monospace`;
      ctx.fillText(sk.group.toUpperCase(), px, py);
      py += 124 * u;
      ctx.fillStyle = "#f4f6fb";
      ctx.font = `700 ${116 * u}px ui-monospace, "JetBrains Mono", monospace`;
      ctx.fillText(sk.name, px, py);
      py += 36 * u;
      ctx.fillStyle = accent;
      ctx.fillRect(px, py, 160 * u, 6 * u);
      py += 92 * u;
      ctx.fillStyle = "rgba(244,246,251,0.88)";
      ctx.font = `400 ${50 * u}px ui-sans-serif, system-ui, sans-serif`;
      wrapText(ctx, sk.description, px, py, W - 184 * u, 68 * u);
      ctx.fillStyle = "rgba(244,246,251,0.3)";
      ctx.font = `400 ${32 * u}px ui-monospace, monospace`;
      ctx.fillText("▌ press another key", px, footY);
    }

    // --- glossy glass glare + vignette for a real-panel feel ---
    ctx.globalCompositeOperation = "screen";
    const glare = ctx.createLinearGradient(0, 0, W * 0.65, H);
    glare.addColorStop(0, "rgba(255,255,255,0.10)");
    glare.addColorStop(0.22, "rgba(255,255,255,0.025)");
    glare.addColorStop(0.5, "rgba(255,255,255,0)");
    ctx.fillStyle = glare;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
    const vig = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.2, W / 2, H * 0.5, H * 0.8);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.4)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    ctx.restore();
    tex.needsUpdate = true;
  }, [tex, selected]);

  return tex;
}

// ---------------------------------------------------------------------------
//  MACBOOK
// ---------------------------------------------------------------------------
export default function TechKeyboard3D({ quality }: { quality: "high" | "mid" | "low" }) {
  const outer = useRef<THREE.Group>(null); // anchor + visibility gate
  const floatBob = useRef<THREE.Group>(null); // bob + appear scale
  const dragInner = useRef<THREE.Group>(null); // drag offset (springs home)
  const body = useRef<THREE.Group>(null); // everything that fades (opacity)
  const lid = useRef<THREE.Group>(null); // hinge rotation (open / close)

  const [selected, setSelected] = useState<number | null>(null);
  const setCursorHover = useApp((s) => s.setCursorHover);
  const { camera } = useThree();
  const screenTex = useScreenTexture(selected);

  const wasIn = useRef(false);
  // drag physics (offset space; home = origin)
  const dragging = useRef(false);
  const dragPos = useRef(new THREE.Vector3());
  const dragVel = useRef(new THREE.Vector3());
  const plane = useRef(new THREE.Plane());
  const grabOff = useRef(new THREE.Vector3());
  const _hit = useRef(new THREE.Vector3());
  const _dir = useRef(new THREE.Vector3());
  const _world = useRef(new THREE.Vector3());
  const _target = useRef(new THREE.Vector3());

  // release drag on a global pointer-up
  useEffect(() => {
    const end = () => {
      if (!dragging.current) return;
      dragging.current = false;
      setCursorHover(false);
    };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, [setCursorHover]);

  const startDrag = (e: ThreeEvent<PointerEvent>) => {
    dragging.current = true;
    setCursorHover(true);
    _world.current.copy(ANCHOR).add(dragPos.current);
    camera.getWorldDirection(_dir.current);
    plane.current.setFromNormalAndCoplanarPoint(_dir.current, _world.current);
    if (e.ray.intersectPlane(plane.current, _hit.current)) {
      grabOff.current.subVectors(_world.current, _hit.current);
    } else grabOff.current.set(0, 0, 0);
    dragVel.current.set(0, 0, 0);
  };

  useFrame((state, delta) => {
    if (!outer.current || !floatBob.current || !dragInner.current || !lid.current) return;
    const dt = Math.min(delta, 0.05);
    const { dist } = sectionProgress(scrollRef.current, SECTION_INDEX);

    // appear (fades in on the way in, out a touch earlier on the way out),
    // exitP (drives the close-and-sink so the camera never flies through it),
    // openP (lid lifts on entry, slams shut on exit).
    const exitP = THREE.MathUtils.smoothstep(dist, 0.0, 0.38);
    // Entry starts late (≈ −0.45) so the laptop stays fully hidden through the
    // astronaut fly-through (≈ −0.58) and never bleeds over the previous section.
    const appear =
      THREE.MathUtils.smoothstep(dist, -0.45, -0.12) * (1 - THREE.MathUtils.smoothstep(dist, 0.12, 0.5));
    const openP = THREE.MathUtils.smoothstep(dist, -0.42, -0.05) * (1 - exitP);
    const visible = appear > 0.002;

    outer.current.visible = visible;
    if (!visible) {
      if (wasIn.current) {
        dragging.current = false;
        setCursorHover(false);
        wasIn.current = false;
      }
      return;
    }
    wasIn.current = true;
    const t = state.clock.elapsedTime;

    // bob + appear-scale, lowered to REST_Y, and sinking on exit so it drops
    // out of the camera's flight path to the next section
    floatBob.current.position.set(
      Math.sin(t * 0.21) * 0.14,
      REST_Y + Math.sin(t * 0.5) * 0.18 - exitP * SINK,
      Math.cos(t * 0.25) * 0.1
    );
    floatBob.current.rotation.y = Math.sin(t * 0.16) * 0.05;
    floatBob.current.scale.setScalar(LAPTOP_SCALE * (0.9 + 0.1 * appear));

    // lid open / close
    lid.current.rotation.x = LID_CLOSED + (LID_OPEN - LID_CLOSED) * openP;

    // drag / spring-home
    if (dragging.current) {
      _world.current.copy(ANCHOR).add(dragPos.current);
      camera.getWorldDirection(_dir.current);
      plane.current.setFromNormalAndCoplanarPoint(_dir.current, _world.current);
      state.raycaster.setFromCamera(state.pointer, state.camera);
      if (state.raycaster.ray.intersectPlane(plane.current, _hit.current)) {
        _target.current.copy(_hit.current).add(grabOff.current).sub(ANCHOR);
        dragPos.current.lerp(_target.current, 1 - Math.exp(-40 * dt));
      }
      dragVel.current.set(0, 0, 0);
    } else {
      // critically-damped spring back to home (origin)
      _target.current.copy(dragPos.current).multiplyScalar(-2.6); // accel = -k·x
      dragVel.current.addScaledVector(_target.current, dt);
      dragVel.current.multiplyScalar(Math.exp(-3.4 * dt));
      dragPos.current.addScaledVector(dragVel.current, dt);
    }
    dragInner.current.position.copy(dragPos.current);

    // fade all materials together (skip the invisible drag hit-box)
    if (body.current) {
      body.current.traverse((o) => {
        if (o.userData?.skipFade) return;
        const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (!m) return;
        if (Array.isArray(m)) m.forEach((x) => (x.opacity = appear));
        else m.opacity = appear;
      });
    }
  });

  const techKeys = LAYOUT.keys;

  return (
    <group ref={outer} position={ANCHOR.toArray()} visible={false}>
      <group ref={floatBob}>
        <group ref={dragInner}>
          {/* resting pose — straight (no yaw); the head-on camera looks slightly
              down, so only a gentle base tilt is needed to read the keys */}
          <group ref={body} rotation={[0.34, 0, 0]}>
            {/* base / unibody */}
            <RoundedBox args={[BODY_W, BODY_H, BODY_D]} radius={0.13} smoothness={4} position={[0, 0, 0]}>
              {/* envMapIntensity 0 → the silver stays metallic (lit by the white
                  point-light rig) but stops mirroring the scene's warm amber
                  Environment, which is what made the yellow shimmer sweep across
                  the body as the laptop bobs */}
              <meshStandardMaterial color="#c7ccd4" roughness={0.42} metalness={0.62} envMapIntensity={0} transparent />
            </RoundedBox>
            {/* keyboard well — sized to exactly the key grid so the only dark
                that shows is the thin gaps between caps; the metal body surrounds
                the grid cleanly (no dark mat overlapping the unibody). Tucked a
                hair under the outer caps so there's no dark rim at the edges. */}
            <RoundedBox
              args={[LAYOUT.deckW - GAP, 0.07, LAYOUT.deckD - ROW_GAP]}
              radius={0.03}
              smoothness={3}
              position={[0, DECK_TOP - 0.04, KEYS_DZ]}
            >
              <meshStandardMaterial color="#0d1016" roughness={0.7} metalness={0.3} transparent />
            </RoundedBox>

            {/* tech keys — the whole stack, nothing else */}
            {techKeys.map((k) => (
              <TechKey key={k.tech} k={k} skill={SKILLS[k.tech]} selected={selected === k.tech} onSelect={setSelected} />
            ))}

            {/* hinge + lid */}
            <group position={[0, HINGE_Y, -BODY_D / 2 + 0.06]}>
              <group ref={lid}>
                {/* aluminium lid back */}
                <RoundedBox args={[BODY_W, LID_T, BODY_D * 0.94]} radius={0.12} smoothness={4} position={[0, 0, (BODY_D * 0.94) / 2]}>
                  {/* envMapIntensity 0 → the silver stays metallic (lit by the white
                  point-light rig) but stops mirroring the scene's warm amber
                  Environment, which is what made the yellow shimmer sweep across
                  the body as the laptop bobs */}
              <meshStandardMaterial color="#c7ccd4" roughness={0.42} metalness={0.62} envMapIntensity={0} transparent />
                </RoundedBox>
                {/* black screen bezel — matte so the display never z-fights with a sheen */}
                <mesh position={[0, -LID_T / 2 - 0.002, (BODY_D * 0.94) / 2]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
                  <planeGeometry args={[BODY_W * 0.96, BODY_D * 0.9]} />
                  <meshStandardMaterial color="#050608" roughness={0.98} metalness={0} transparent />
                </mesh>
                {/* the display — depthTest off + renderOrder so it ALWAYS paints over the bezel */}
                {screenTex && (
                  <mesh position={[0, -LID_T / 2 - 0.05, (BODY_D * 0.94) / 2]} rotation={[Math.PI / 2, 0, 0]} renderOrder={3} raycast={() => null}>
                    <planeGeometry args={[BODY_W * 0.93, BODY_D * 0.88]} />
                    <meshBasicMaterial map={screenTex} transparent toneMapped={false} side={THREE.DoubleSide} depthTest={false} />
                  </mesh>
                )}
              </group>
            </group>

            {/* invisible grab box for dragging (keys intercept their own clicks) */}
            <mesh
              position={[0, BODY_H, 0]}
              userData={{ skipFade: true }}
              onPointerDown={startDrag}
              onPointerOver={() => setCursorHover(true)}
              onPointerOut={() => !dragging.current && setCursorHover(false)}
            >
              <boxGeometry args={[BODY_W * 1.04, BODY_H + KEY_H + 0.4, BODY_D * 1.1]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>

            {/* key-light rig — top, front fill and side fills so every keycap
                reads evenly (no dark patches) */}
            <pointLight color="#ffffff" intensity={3.4} distance={22} decay={2} position={[0, 6, 6]} />
            <pointLight color="#f2f5ff" intensity={2.2} distance={22} decay={2} position={[0, 1.5, 9]} />
            <pointLight color="#9fb4ff" intensity={1.6} distance={20} decay={2} position={[-6, 3, 5]} />
            <pointLight color="#dde6f2" intensity={1.2} distance={20} decay={2} position={[6, 3, 5]} />
            {quality !== "low" && (
              <>
                <pointLight color="#ff5f8f" intensity={4} distance={7} decay={2} position={[-BODY_W / 2, -0.6, BODY_D / 2]} />
                <pointLight color="#7fd1ff" intensity={4} distance={7} decay={2} position={[BODY_W / 2, -0.6, BODY_D / 2]} />
              </>
            )}
          </group>
        </group>
      </group>
    </group>
  );
}
