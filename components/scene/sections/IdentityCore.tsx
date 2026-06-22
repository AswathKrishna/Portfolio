"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { scrollRef, pointerRef, pointerActive, revealRef } from "@/lib/store";
import { sectionProgress } from "@/lib/layout";
import { HEX } from "@/lib/theme";

// ---------------------------------------------------------------------------
//  Sample the letters "AK" into a cloud of target positions.
// ---------------------------------------------------------------------------
function sampleAK(scale: number): Float32Array {
  if (typeof document === "undefined") return new Float32Array(0);
  // Rasterise the letters at a HIGHER internal resolution (the original grid was
  // 600×300, scaled up here) and sample EVERY pixel — many more, finer gold beads
  // packed tighter, so the monogram reads as a crisp, high-density letterform
  // instead of coarse low-res grain. SX/SY (world size) are unchanged, so the AK
  // keeps the exact same on-screen footprint — only the bead resolution goes up.
  const w = Math.round(600 * scale);
  const h = Math.round(300 * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#fff";
  // weight 400 (down from bold/700) → noticeably thinner letter strokes.
  ctx.font = `400 ${Math.round(240 * scale)}px 'JetBrains Mono', ui-monospace, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("AK", w / 2, h / 2 + 8 * scale);

  const data = ctx.getImageData(0, 0, w, h).data;
  const pts: number[] = [];
  const SX = 8.4; // world width — larger so AK reads big, like the reference
  const SY = 4.2;
  const SLANT = 0.2; // rightward italic lean (top shifts right) per the reference
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4];
      if (a > 130) {
        // Tiny organic jitter so the dense grid never reads as a regular lattice
        // — kept WELL under the (now much tighter) bead spacing so the letter
        // edges stay crisp instead of fuzzing out.
        const jx = (Math.random() - 0.5) * 0.012;
        const jy = (Math.random() - 0.5) * 0.012;
        const px = (x / w - 0.5) * SX + jx;
        const py = -(y / h - 0.5) * SY + jy;
        pts.push(
          px + py * SLANT, // shear the column → slanted "AK"
          py,
          (Math.random() - 0.5) * 0.34
        );
      }
    }
  }
  return new Float32Array(pts);
}

const vert = /* glsl */ `
  uniform float uTime;
  uniform float uAssemble;
  uniform float uPixelRatio;
  attribute vec3 aScatter;
  attribute float aSeed;
  attribute vec3 aDisp;     // CPU-driven cursor push with a slow viscous settle
  varying float vSeed;
  varying float vGlow;
  varying float vZ;

  void main() {
    vSeed = aSeed;
    vec3 tpos = position;
    // Every bead floats on its OWN slow path through space — independent
    // direction, rate, radius and a depth bob — so the formed monogram reads
    // as many free-floating gold balls gently drifting in space, never one
    // attached mass. Slow rates keep it calm (no fast flicker / shimmer).
    float s = aSeed;
    float a1 = uTime * (0.47 + 0.40 * s) + s * 40.0;             // XY drift angle (~7–13s/loop, faster)
    float a2 = uTime * (0.35 + 0.20 * fract(s * 7.3)) + s * 17.0; // depth bob
    // Each ball slowly traces its OWN small CLOSED loop around its rest spot — a
    // clearly visible "moving around in space" wander, but kept to a SHORT
    // distance so the loop always returns and the monogram holds its AK shape.
    float rad = 0.04 + 0.035 * s;                                // 0.04–0.075 world
    tpos.x += rad * cos(a1);
    tpos.y += rad * 0.9 * sin(a1 * 1.17 + 1.6);                  // ellipse, not circle
    tpos.z += (0.04 + 0.03 * s) * sin(a2);                       // roam in depth too

    vec3 pos = mix(aScatter, tpos, uAssemble);

    // Persistent cursor displacement: the CPU pushes beads OUT near the cursor
    // and lets them ooze back to rest slowly (heavy, igloo-like settle). The
    // displacement fades with assembly so it only acts on the formed monogram.
    pos += aDisp * uAssemble;

    vGlow = clamp(length(aDisp) * 2.2, 0.0, 0.6);
    vZ = pos.z; // world-ish depth → foreground/background contrast

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    // Uniform beads — every ball the SAME size (perspective scaling only).
    // Kept small relative to the (now very tight) bead spacing so even at this
    // high count each ball keeps its own lit/shadow 3D shading and reads as a
    // distinct grain — a dense, living beaded letterform, NOT the old smeared
    // foam. The per-ball motion above further separates neighbours by parallax.
    gl_PointSize = 0.50 * uPixelRatio * (46.0 / max(-mv.z, 0.1));
    gl_Position = projectionMatrix * mv;
  }
`;

// Each bead is shaded as a tiny 3D gold SPHERE (a "spherical impostor"): a fake
// surface normal is derived from the sprite coordinate and lit by one key light,
// so every ball has a bright lit side and a dark shadow side. Dark, rich gold
// with minimal glow — still one draw call for all ~9k beads.
const frag = /* glsl */ `
  precision highp float;
  uniform vec3 uLightDir;   // key-light direction, steered by the cursor (torch)
  varying float vSeed;
  varying float vGlow;
  varying float vZ;

  void main() {
    // circular silhouette from the point sprite
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(uv, uv);
    if (r2 > 1.0) discard;

    // Fake sphere normal → each sprite reads as a real 3D bead.
    vec3 N = vec3(uv.x, uv.y, sqrt(max(0.0, 1.0 - r2)));
    vec3 L = normalize(uLightDir);               // cursor-steered key light (torch)
    vec3 V = vec3(0.0, 0.0, 1.0);                 // view direction (toward camera)
    vec3 H = normalize(L + V);
    float diff = clamp(dot(N, L), 0.0, 1.0);
    // glossy specular + fresnel rim → polished gold instead of matte/opaque.
    // Both use FIXED light/view directions (no uTime) → the gloss never shimmers.
    float spec = pow(clamp(dot(N, H), 0.0, 1.0), 42.0);
    float fres = pow(1.0 - clamp(N.z, 0.0, 1.0), 2.5);

    // Classic metallic gold (~#D4AF37) — colour reverted from the bronze.
    // A whisper of per-bead variation (colour, not lighting).
    vec3 gold = vec3(0.83, 0.66, 0.22) * (0.94 + 0.10 * vSeed);
    float shade = 0.30 + 0.60 * diff;
    vec3 col = gold * shade;

    // polished gold sheen — warm-white hotspot + warm gold rim fresnel.
    col += spec * vec3(1.0, 0.95, 0.80) * 0.72;
    col += fres * vec3(0.92, 0.68, 0.30) * 0.32;

    // warm accent only where the cursor bulges the cloud (interaction nicety)
    col = mix(col, vec3(0.90, 0.66, 0.30), clamp(vGlow, 0.0, 0.45));

    // Each ball is fully OPAQUE (alpha 1) — keeps the dark-halo fix from the
    // outline removal (only the colour was reverted, not the opacity).
    gl_FragColor = vec4(col, 1.0);
  }
`;

function AKParticles({ scale }: { scale: number }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const pts = useRef<THREE.Points>(null);
  const { camera, gl } = useThree();

  // Reusable raycast scratch — unprojects the screen cursor onto the AK's
  // plane so the scatter lands exactly under the pointer. No per-frame alloc.
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);

  // CPU-side cursor-displacement sim (slow viscous settle) — refs to the live
  // buffers so the frame loop can read rest positions / seeds and write disp.
  const posRef = useRef<Float32Array | null>(null);
  const seedRef = useRef<Float32Array | null>(null);
  const dispRef = useRef<Float32Array | null>(null);
  const velRef = useRef<Float32Array | null>(null); // per-bead spring velocity
  const dispAttr = useRef<THREE.BufferAttribute | null>(null);
  const lastTouch = useRef(-99); // uTime of last cursor contact (gates the sim)
  // Pending click shockwave: stores the cursor NDC at pointer-down. Resolved on
  // the next frame (where camera/raycast are handy) into a one-shot radial
  // impulse on the velocity buffer — the home-spring then snaps the AK back.
  const burst = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const onDown = () => {
      // Only while the AK is the on-screen subject.
      if (scrollRef.current < 0.32) {
        burst.current = { x: pointerRef.current.x, y: pointerRef.current.y };
      }
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);

  const geo = useMemo(() => {
    const targets = sampleAK(scale);
    const n = targets.length / 3;
    const scatter = new Float32Array(n * 3);
    const seeds = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const r = 9 + Math.random() * 9;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      scatter[i * 3] = r * Math.sin(ph) * Math.cos(th);
      scatter[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      scatter[i * 3 + 2] = r * Math.cos(ph);
      seeds[i] = Math.random();
    }
    const disp = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3); // spring velocity → enables the bounce-back
    const dAttr = new THREE.BufferAttribute(disp, 3);
    dAttr.setUsage(THREE.DynamicDrawUsage);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(targets, 3));
    g.setAttribute("aScatter", new THREE.BufferAttribute(scatter, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    g.setAttribute("aDisp", dAttr);
    posRef.current = targets;
    seedRef.current = seeds;
    dispRef.current = disp;
    velRef.current = vel;
    dispAttr.current = dAttr;
    return g;
  }, [scale]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAssemble: { value: 0 },
      // Key-light direction. Eased toward the cursor each frame so the gold
      // monogram glints and shifts its lit/shadow side as you sweep the pointer
      // (a "torch over gold" feel). Defaults to the original upper-left key.
      uLightDir: { value: new THREE.Vector3(-0.45, 0.55, 0.8) },
      // Match the ACTUAL renderer pixel ratio (per quality tier: low 1.25 / mid
      // 1.5 / high 2) so every ball is the SAME on-screen size on every tier —
      // not 1.6× oversized on low as window.devicePixelRatio would make it.
      uPixelRatio: { value: gl.getPixelRatio() },
    }),
    [gl]
  );

  useFrame((_, delta) => {
    if (!mat.current) return;
    // Clamp dt so a dropped frame can't produce a jump — keeps motion smooth.
    const dt = Math.min(delta, 0.05);
    // Drive the material's OWN uniforms — the captured object is not always the
    // same reference the GLSL program reads from.
    const u = mat.current.uniforms;
    u.uTime.value += delta;

    // ---- TORCH: ease the key-light direction toward the cursor. When the
    // pointer rests (or hasn't moved), it eases back to the default upper-left
    // key. xy follow the normalised pointer; z stays positive (toward viewer).
    const ld = u.uLightDir.value as THREE.Vector3;
    const tlx = pointerActive.current ? pointerRef.current.x * 0.85 : -0.45;
    const tly = pointerActive.current ? pointerRef.current.y * 0.85 : 0.55;
    const lk = 1 - Math.exp(-4 * dt);
    ld.x += (tlx - ld.x) * lk;
    ld.y += (tly - ld.y) * lk;
    ld.z = 0.8;

    // ---- SHOCKWAVE: a pending click injects a one-shot outward impulse into
    // the velocity buffer (Gaussian falloff from the click point, plus a pop
    // toward the viewer). The existing home-spring reassembles the AK.
    if (burst.current && pts.current && velRef.current && posRef.current && seedRef.current) {
      ndc.set(burst.current.x, burst.current.y);
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plane, hit)) {
        pts.current.worldToLocal(hit);
        const bx = hit.x;
        const by = hit.y;
        const vel = velRef.current;
        const pos = posRef.current;
        const sd = seedRef.current;
        const BURST = 22; // peak impulse (world/s)
        const SIG2 = 2 * 1.0 * 1.0; // 2σ² for the Gaussian reach (~1 world)
        const n = vel.length / 3;
        for (let i = 0; i < n; i++) {
          const i3 = i * 3;
          const dx = pos[i3] - bx;
          const dy = pos[i3 + 1] - by;
          const d2 = dx * dx + dy * dy;
          const invd = 1 / Math.max(Math.sqrt(d2), 1e-4);
          const fall = Math.exp(-d2 / SIG2);
          const imp = BURST * fall * (0.7 + 0.6 * sd[i]);
          vel[i3] += dx * invd * imp;
          vel[i3 + 1] += dy * invd * imp;
          vel[i3 + 2] += (4 + 6 * sd[i]) * fall; // pop toward the camera
        }
        lastTouch.current = u.uTime.value; // keep the sim integrating so it settles
      }
      burst.current = null;
    }

    const { enter, dist } = sectionProgress(scrollRef.current, 0);
    // Hold the AK FULLY SOLID through the initial / small scroll. The camera
    // only reaches the AK plane around dist≈0.4, so the beads stay locked in
    // the monogram until dist 0.30 (the user has scrolled NEAR it), then burst
    // apart fast — ~30% assembled at the punch — so the explosion is SEEN in
    // the approach, fully gone by 0.45 just as the camera passes through.
    // (Previously the dissolve began at dist 0.1 ≈ 2% scroll, so even a tiny
    // scroll scattered it — now it only scatters on approach.)
    const dissolve = 1 - THREE.MathUtils.smoothstep(dist, 0.30, 0.45);
    // Hold the beads scattered behind the boot veil; only once the screen
    // begins to lift (revealRef) do they gather into the AK — so the assembly
    // is actually seen forming as the black fades.
    const target = revealRef.current ? enter * dissolve : 0;
    u.uAssemble.value += (target - u.uAssemble.value) * (1 - Math.exp(-2.2 * dt));

    // Cursor interaction only while the AK is on screen and the pointer moved.
    // Matches the group's own visibility cutoff (0.32) so interaction never
    // silently turns off while the AK is still visible on screen.
    const active = pointerActive.current && scrollRef.current < 0.32;
    let hx = 1e9; // cursor pos in AK-local space; far away ⇒ no push
    let hy = 1e9;
    if (active && pts.current) {
      ndc.set(pointerRef.current.x, pointerRef.current.y);
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plane, hit)) {
        pts.current.worldToLocal(hit); // world → AK-local
        hx = hit.x;
        hy = hit.y;
        lastTouch.current = u.uTime.value;
      }
    }

    // Per-bead DUAL-FORCE FIELD + spring physics. The cursor behaves like a
    // magnetic field: beads at MEDIUM range are pulled gently INWARD (a gold
    // swarm gathers around the cursor) while beads UP CLOSE are shoved OUT (a
    // clean void opens right at the cursor point). A faint tangential force lets
    // the swarm ORBIT as it gathers. A spring toward each bead's SAVED home plus
    // damping reforms the AK the instant the cursor leaves. We keep integrating
    // for a few seconds after the last touch so it fully settles, then idle.
    // Geometry, colours, lighting and the AK shape are untouched — only the
    // per-bead offset moves.
    const disp = dispRef.current;
    const vel = velRef.current;
    const pos = posRef.current;
    const seeds = seedRef.current;
    const settling = u.uTime.value - lastTouch.current < 4.5;
    if (disp && vel && pos && seeds && (active || settling)) {
      // AK-local radii (the cloud is only ~3.7 wide). Unlike a plain repulsion
      // bubble, this field has STRUCTURE — an inner repulsion well ringed by an
      // outer attraction band — so a wider reach doesn't just bloat the whole
      // logo: it sculpts a sharp void wrapped in a gathered, orbiting swarm.
      const R_IN = 0.42; // inner repulsion radius → carves the void
      const R_OUT = 1.45; // outer attraction radius → swarm gather range
      const SPAN = R_OUT - R_IN;
      const REPEL = 34; // outward force inside R_IN
      const ATTRACT = 19; // inward pull across the attraction band
      const SWIRL = 9; // tangential force → the swarm orbits as it gathers
      const REPEL_Z = 12; // void pops toward the viewer so it reads in 3D
      const K = 26; // spring home → reforms the AK cleanly
      const C = 6.5; // damping (ζ≈0.64) → fluid, lightly-settled return
      const n = disp.length / 3;
      for (let i = 0; i < n; i++) {
        const i3 = i * 3;
        const dx = pos[i3] - hx; // bead-home → cursor, AK-local
        const dy = pos[i3 + 1] - hy;
        const d = Math.sqrt(dx * dx + dy * dy);
        const invd = 1 / Math.max(d, 1e-4);
        let fRad = 0; // +outward (repel) / −inward (attract)
        let fTan = 0; // tangential (CCW) → orbital swirl
        let fz = 0;
        if (d < R_IN) {
          // strong feathered repulsion — clears the centre, fades to 0 at R_IN
          const lin = 1 - d / R_IN;
          const soft = lin * Math.sqrt(lin); // ≈ lin^1.5
          fRad = soft * REPEL * (0.8 + 0.5 * seeds[i]); // per-bead variation
          fz = soft * REPEL_Z;
        } else if (d < R_OUT) {
          // attraction window: 0 at both rims, peaks mid → gentle inward gather
          const u01 = (d - R_IN) / SPAN;
          const bump = Math.sin(Math.PI * u01); // smooth 0 → 1 → 0
          fRad = -bump * ATTRACT * (0.8 + 0.5 * seeds[i]);
          fTan = bump * SWIRL;
        }
        // radial (outward) + tangential (CCW) force, both in AK-local XY
        const fx = dx * invd * fRad - dy * invd * fTan;
        const fy = dy * invd * fRad + dx * invd * fTan;
        // Semi-implicit Euler: accel = field − spring·offset − damping·velocity.
        // Update velocity first, then position → stable, natural spring settle.
        const ax = fx - K * disp[i3] - C * vel[i3];
        const ay = fy - K * disp[i3 + 1] - C * vel[i3 + 1];
        const az = fz - K * disp[i3 + 2] - C * vel[i3 + 2];
        vel[i3] += ax * dt;
        vel[i3 + 1] += ay * dt;
        vel[i3 + 2] += az * dt;
        disp[i3] += vel[i3] * dt;
        disp[i3 + 1] += vel[i3 + 1] * dt;
        disp[i3 + 2] += vel[i3 + 2] * dt;
      }
      if (dispAttr.current) dispAttr.current.needsUpdate = true;
    }
  });

  return (
    // renderOrder 1 → the AK monogram always draws ON TOP of the orbital rings
    // and star-dust (which sit at lower render orders and don't write depth),
    // so the rings never cut across the front of the letters.
    <points ref={pts} geometry={geo} frustumCulled={false} renderOrder={1}>
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        vertexShader={vert}
        fragmentShader={frag}
        transparent={false}
        depthWrite
        depthTest
        blending={THREE.NormalBlending}
      />
    </points>
  );
}

// ---------------------------------------------------------------------------
//  Mini solar system — the beads that used to orbit the rings are now real,
//  texture-mapped planets: nearest ring → Mercury, then Venus, Earth, Mars,
//  Jupiter, Saturn (with its ring). Planet maps: Solar System Scope (CC-BY 4.0).
// ---------------------------------------------------------------------------
type PlanetDef = {
  name: string;
  r: number; // orbital ring radius
  a: number; // start angle
  s: number; // orbital angular speed (all same direction, slower outward)
  size: number; // sphere radius (stylised — gas giants larger, not true scale)
  spin: number; // axial spin speed (Venus retrograde → negative)
  tilt: number; // axial tilt (rad)
  tex: number; // index into the loaded texture array
  ring?: boolean; // Saturn only
};

// Order matters — index used by PlanetDef.tex; [6] is Saturn's ring (RGBA strip).
const PLANET_TEX = [
  "/textures/mercury.jpg",
  "/textures/venus.jpg",
  "/textures/earth_day.jpg",
  "/textures/mars.jpg",
  "/textures/jupiter.jpg",
  "/textures/saturn.jpg",
  "/textures/saturn_ring.png",
];

const PLANETS: PlanetDef[] = [
  { name: "Mercury", r: 3.1, a: 0.4, s: 0.2, size: 0.1, spin: 0.1, tilt: 0.0, tex: 0 },
  { name: "Venus", r: 3.9, a: 2.6, s: 0.155, size: 0.135, spin: -0.05, tilt: 0.05, tex: 1 },
  { name: "Earth", r: 4.8, a: 3.9, s: 0.125, size: 0.14, spin: 0.45, tilt: 0.41, tex: 2 },
  { name: "Mars", r: 5.8, a: 2.3, s: 0.1, size: 0.115, spin: 0.42, tilt: 0.44, tex: 3 },
  { name: "Jupiter", r: 6.9, a: 5.4, s: 0.078, size: 0.27, spin: 0.8, tilt: 0.05, tex: 4 },
  { name: "Saturn", r: 8.1, a: 0.8, s: 0.06, size: 0.22, spin: 0.7, tilt: 0.7, tex: 5, ring: true },
];

// Ring geometry whose UVs run radially (inner→outer across the strip texture's
// width) so Saturn's banded ring maps correctly instead of smearing.
function makeRingGeo(inner: number, outer: number) {
  const geo = new THREE.RingGeometry(inner, outer, 100, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5);
  }
  return geo;
}

function Planet({ def, maps }: { def: PlanetDef; maps: THREE.Texture[] }) {
  const orbit = useRef<THREE.Group>(null);
  const ball = useRef<THREE.Mesh>(null);
  const ang = useRef(def.a);
  const ringGeo = useMemo(
    () => (def.ring ? makeRingGeo(def.size * 1.35, def.size * 2.35) : null),
    [def.ring, def.size]
  );
  useFrame((_, delta) => {
    ang.current += def.s * delta;
    orbit.current?.position.set(Math.cos(ang.current) * def.r, Math.sin(ang.current) * def.r, 0);
    if (ball.current) ball.current.rotation.y += def.spin * delta;
  });
  return (
    <group ref={orbit}>
      {/* axial tilt applied to the planet + its ring as one unit */}
      <group rotation={[def.tilt, 0, 0]}>
        <mesh ref={ball}>
          <sphereGeometry args={[def.size, 40, 40]} />
          <meshStandardMaterial map={maps[def.tex]} roughness={0.92} metalness={0} />
        </mesh>
        {def.ring && ringGeo && (
          <mesh geometry={ringGeo} rotation={[-Math.PI / 2, 0, 0]}>
            <meshStandardMaterial
              map={maps[6]}
              side={THREE.DoubleSide}
              transparent
              depthWrite={false}
              roughness={1}
              metalness={0}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}

// Loads the planet textures (suspends in its OWN boundary so the rest of the
// scene paints immediately) and orbits a Planet on each ring.
function Planets() {
  const maps = useTexture(PLANET_TEX) as THREE.Texture[];
  useMemo(() => {
    maps.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
    });
  }, [maps]);
  return (
    <>
      {PLANETS.map((p) => (
        <Planet key={p.name} def={p} maps={maps} />
      ))}
    </>
  );
}

// Concentric gold orbital rings centred on the AK, with a planet orbiting each.
function OrbitalSystem() {
  // Two innermost rings (r=1.8, r=2.4) removed — they hugged the AK too tightly.
  const radii = [3.1, 3.9, 4.8, 5.8, 6.9, 8.1, 9.4];
  return (
    // Inverted tilt: the slant leans so the right side of the ring system tips
    // away from the viewer, while staying centred on the AK.
    <group rotation={[-0.28, -0.34, -0.05]}>
      {radii.map((r, i) => (
        <mesh key={i} renderOrder={-1}>
          <torusGeometry args={[r, 0.005, 6, 260]} />
          <meshBasicMaterial
            color={HEX.amber}
            transparent
            opacity={i % 2 ? 0.06 : 0.11}
            depthWrite={false}
          />
        </mesh>
      ))}
      <Suspense fallback={null}>
        <Planets />
      </Suspense>
    </group>
  );
}

// Faint twinkling white star-dust scattered through the space behind the AK —
// the soft particle haze visible around the monogram in the reference photo.
const dustVert = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vAlpha;
  void main() {
    float tw = 0.5 + 0.5 * sin(uTime * (0.5 + aSeed * 1.6) + aSeed * 40.0);
    vAlpha = 0.22 + 0.78 * tw;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = (0.3 + aSeed * 0.8) * uPixelRatio * (38.0 / max(-mv.z, 0.1));
    gl_Position = projectionMatrix * mv;
  }
`;
const dustFrag = /* glsl */ `
  precision highp float;
  varying float vAlpha;
  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r = dot(uv, uv);
    if (r > 1.0) discard;
    float soft = smoothstep(1.0, 0.0, r);
    gl_FragColor = vec4(vec3(1.0, 1.0, 1.0), soft * vAlpha * 0.8);
  }
`;

function StarDust({ count }: { count: number }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const geo = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const rr = Math.pow(Math.random(), 0.62) * 8.5;
      const th = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(th) * rr * 1.15;
      pos[i * 3 + 1] = Math.sin(th) * rr * 0.85;
      pos[i * 3 + 2] = -0.5 - Math.random() * 3.5; // behind the monogram
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: {
        value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1,
      },
    }),
    []
  );
  useFrame((_, d) => {
    if (mat.current) mat.current.uniforms.uTime.value += d;
  });
  return (
    <points geometry={geo} frustumCulled={false} renderOrder={-2}>
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        vertexShader={dustVert}
        fragmentShader={dustFrag}
        transparent
        depthWrite={false}
        depthTest={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function IdentityCore({ quality }: { quality: "high" | "mid" | "low" }) {
  const group = useRef<THREE.Group>(null);
  // Bead resolution multiplier: the "AK" is rasterised at scale× the original
  // 600×300 grid and every pixel becomes a bead, so higher scale → many more,
  // finer gold balls and crisper letter edges. ~17k balls at 1.0; ~49k at 1.7.
  // Scaled by tier so weaker GPUs/CPUs (one draw call + the cursor-physics loop)
  // stay smooth while still getting a denser, clearer monogram than before.
  const scale = quality === "high" ? 1.7 : quality === "mid" ? 1.45 : 1.2;
  const dust = quality === "high" ? 90 : quality === "mid" ? 60 : 35;

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    g.visible = scrollRef.current < 0.32;
    if (!g.visible) return;
    // LOOK-AT: the whole cluster eases a few degrees toward the cursor, so the
    // AK feels like it's gently facing you — presence, not a spin. Returns to
    // neutral when the pointer is idle.
    const dt = Math.min(delta, 0.05);
    const tx = pointerActive.current ? -pointerRef.current.y * 0.1 : 0;
    const ty = pointerActive.current ? pointerRef.current.x * 0.14 : 0;
    const k = 1 - Math.exp(-3 * dt);
    g.rotation.x += (tx - g.rotation.x) * k;
    g.rotation.y += (ty - g.rotation.y) * k;
  });

  return (
    <group ref={group} position={[3.0, 0.7, 0]}>
      {/* star-dust behind the monogram (drawn first so the AK occludes it) */}
      <StarDust count={dust} />
      <AKParticles scale={scale} />
      <OrbitalSystem />
      {/* warm fill — kept low so it doesn't tint the planets amber */}
      <pointLight position={[1.6, 1.8, 4]} color={HEX.amber} intensity={1.3} distance={22} decay={2} />
      {/* neutral "sun" from the flare direction (upper-right / front) → gives
          every planet a clear lit side and a dark side. Local point light with a
          bounded distance so it never bleeds into other sections. Intensity
          matches the JourneyTimeline earth's sun (physically-based lighting). */}
      <pointLight position={[6, 5, 10]} color={0xfff4e6} intensity={12} distance={90} decay={2} />
    </group>
  );
}
