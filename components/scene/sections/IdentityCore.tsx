"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { scrollRef, pointerRef, pointerActive } from "@/lib/store";
import { sectionProgress } from "@/lib/layout";
import { HEX } from "@/lib/theme";

// ---------------------------------------------------------------------------
//  Sample the letters "AK" into a cloud of target positions.
// ---------------------------------------------------------------------------
function sampleAK(step: number): Float32Array {
  if (typeof document === "undefined") return new Float32Array(0);
  const w = 560;
  const h = 280;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 220px 'JetBrains Mono', ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("AK", w / 2, h / 2 + 8);

  const data = ctx.getImageData(0, 0, w, h).data;
  const pts: number[] = [];
  const SX = 7.4; // world width — larger so AK reads big, like the reference
  const SY = 3.7;
  const SLANT = 0.2; // rightward italic lean (top shifts right) per the reference
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const a = data[(y * w + x) * 4];
      if (a > 130) {
        const jx = (Math.random() - 0.5) * 0.04;
        const jy = (Math.random() - 0.5) * 0.04;
        const px = (x / w - 0.5) * SX + jx;
        const py = -(y / h - 0.5) * SY + jy;
        pts.push(
          px + py * SLANT, // shear the column → slanted "AK"
          py,
          (Math.random() - 0.5) * 0.55
        );
      }
    }
  }
  return new Float32Array(pts);
}

const vert = /* glsl */ `
  uniform float uTime;
  uniform float uAssemble;
  uniform float uReact;     // 0..1 — cursor-interaction gate
  uniform vec3 uPointer;    // cursor contact point, in AK-LOCAL space
  uniform float uPixelRatio;
  attribute vec3 aScatter;
  attribute float aSeed;
  varying float vSeed;
  varying float vGlow;
  varying float vZ;

  void main() {
    vSeed = aSeed;
    vec3 tpos = position;
    // Each molten bead traces a tiny circle around its rest position, so the
    // beads slowly swirl/rotate in place while the AK shape — and the whole
    // composition — stay fixed and centered.
    float ph = uTime * 0.55 + aSeed * 40.0;
    float orb = 0.028 + 0.022 * aSeed;
    tpos.x += orb * cos(ph);
    tpos.y += orb * sin(ph);
    tpos.z += 0.04 * sin(uTime * 1.5 + aSeed * 24.0);

    vec3 pos = mix(aScatter, tpos, uAssemble);

    // Localized scatter: ONLY the beads within a tight radius of the cursor's
    // point of contact push apart. Everything else holds perfectly still, and
    // the touched beads spring straight back the instant the cursor leaves.
    vec2 toP = pos.xy - uPointer.xy;
    float d = length(toP);
    float fall = exp(-d * d * 24.0) * uReact * uAssemble;  // tight Gaussian
    vec2 dir = toP / max(d, 1e-4);
    float amt = fall * (0.7 + 0.6 * aSeed);                // per-bead variation
    pos.xy += dir * amt * 0.14;   // subtle in-plane dispersal
    pos.z  += fall * 0.12;        // faint pop toward the viewer
    vGlow = fall;
    vZ = pos.z; // world-ish depth → foreground/background contrast

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    // Chunky molten beads — wide size spread (many small, a few large balls).
    gl_PointSize = (pow(aSeed, 1.7) * 1.5 + 0.7) * uPixelRatio * (46.0 / max(-mv.z, 0.1));
    gl_Position = projectionMatrix * mv;
  }
`;

// Each point is shaded as a lit sphere impostor: we rebuild a hemisphere
// normal from gl_PointCoord and run a small studio-lighting model so the
// cloud reads as thousands of solid beads instead of a glowing haze.
const frag = /* glsl */ `
  precision highp float;
  varying float vSeed;
  varying float vGlow;
  varying float vZ;

  void main() {
    // rebuild sphere from the point sprite — hard circular silhouette
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(uv, uv);
    if (r2 > 1.0) discard;
    float z = sqrt(1.0 - r2);
    vec3 N = vec3(uv.x, -uv.y, z); // screen-up = +y

    // molten-gold base — deep amber → bright gold per-bead variation
    vec3 base = mix(vec3(0.55, 0.36, 0.12), vec3(1.0, 0.82, 0.42), vSeed);

    vec3 V = vec3(0.0, 0.0, 1.0);
    // multi-directional studio illumination
    vec3 L1 = normalize(vec3(0.45, 0.75, 0.65));  // key
    vec3 L2 = normalize(vec3(-0.7, -0.1, 0.5));   // fill
    vec3 L3 = normalize(vec3(0.0, -0.65, 0.4));   // bounce

    float diffK = max(dot(N, L1), 0.0);
    float diffF = max(dot(N, L2), 0.0);
    float diffB = max(dot(N, L3), 0.0);

    float ambient = 0.34;
    float lit = ambient + diffK * 0.95 + diffF * 0.34 + diffB * 0.16;

    // tiny crisp specular highlight
    vec3 H = normalize(L1 + V);
    float spec = pow(max(dot(N, H), 0.0), 64.0) * 0.9;

    // rim light defines each silhouette against its neighbours
    float rim = pow(1.0 - z, 2.5) * 0.5;

    // subtle subsurface warmth where light wraps the bead
    float sss = pow(max(dot(-N, L1), 0.0), 2.0) * 0.12;

    // baked ambient occlusion — darken the lower hemisphere a touch
    float ao = mix(0.78, 1.0, smoothstep(-1.0, 0.6, N.y));

    vec3 col = base * lit * ao
             + spec * vec3(1.0, 0.96, 0.85)
             + rim * vec3(0.85, 0.74, 0.5)
             + sss * vec3(1.0, 0.9, 0.72);

    // depth contrast: foreground beads brighter, background sink back
    float fg = smoothstep(-0.7, 0.7, vZ);
    col *= mix(0.6, 1.08, fg);

    // amber accent only on cursor-bulged / sparse highlighted beads
    vec3 amber = vec3(1.0, 0.72, 0.32);
    col = mix(col, amber, clamp(vGlow * 1.3 + step(0.92, vSeed) * 0.25, 0.0, 0.85));

    gl_FragColor = vec4(col, 1.0);
  }
`;

function AKParticles({ step }: { step: number }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const pts = useRef<THREE.Points>(null);
  const { camera } = useThree();

  // Reusable raycast scratch — unprojects the screen cursor onto the AK's
  // plane so the scatter lands exactly under the pointer. No per-frame alloc.
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);

  const geo = useMemo(() => {
    const targets = sampleAK(step);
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
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(targets, 3));
    g.setAttribute("aScatter", new THREE.BufferAttribute(scatter, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    return g;
  }, [step]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAssemble: { value: 0 },
      uReact: { value: 0 },
      uPointer: { value: new THREE.Vector3(99, 99, 0) },
      uPixelRatio: {
        value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1,
      },
    }),
    []
  );

  useFrame((_, delta) => {
    if (!mat.current) return;
    // Clamp dt so a dropped frame can't produce a jump — keeps motion smooth.
    const dt = Math.min(delta, 0.05);
    // Drive the material's OWN uniforms — the captured object is not always the
    // same reference the GLSL program reads from.
    const u = mat.current.uniforms;
    u.uTime.value += delta;

    const { enter, dist } = sectionProgress(scrollRef.current, 0);
    // assemble at entry, dissolve as we fly through and past (fps-independent)
    const dissolve = 1 - THREE.MathUtils.smoothstep(dist, 0.35, 1.05);
    u.uAssemble.value +=
      (enter * dissolve - u.uAssemble.value) * (1 - Math.exp(-4 * dt));

    // Cursor interaction only while the AK is on screen and the pointer moved.
    const active = pointerActive.current && scrollRef.current < 0.3;
    const cold = u.uReact.value < 0.02; // first frame of (re)entering contact
    u.uReact.value += ((active ? 1 : 0) - u.uReact.value) * (1 - Math.exp(-14 * dt));

    if (active && pts.current) {
      // Unproject the real cursor onto the AK plane → exact point of contact.
      ndc.set(pointerRef.current.x, pointerRef.current.y);
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plane, hit)) {
        pts.current.worldToLocal(hit); // world → AK-local for the shader
        // Snap on cold start, then track fast: responsive, lag-free follow.
        const k = cold ? 1 : 1 - Math.exp(-26 * dt);
        u.uPointer.value.x += (hit.x - u.uPointer.value.x) * k;
        u.uPointer.value.y += (hit.y - u.uPointer.value.y) * k;
      }
    }
  });

  return (
    <points ref={pts} geometry={geo} frustumCulled={false}>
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

// A single bright bead orbiting along one of the rings.
function OrbitDot({
  r,
  a,
  s,
  color,
  size,
}: {
  r: number;
  a: number;
  s: number;
  color: number;
  size: number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const ang = useRef(a);
  useFrame((_, delta) => {
    ang.current += s * delta;
    ref.current?.position.set(Math.cos(ang.current) * r, Math.sin(ang.current) * r, 0);
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[size, 14, 14]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

// Concentric gold orbital rings centred on the AK — a quiet halo system with
// a few glowing beads tracing the rings and one magenta accent orb below.
function OrbitalSystem() {
  const radii = [1.6, 2.3, 3.1, 4.0, 5.0, 6.1, 7.3];
  const dots = [
    { r: 2.3, a: 1.1, s: 0.22, color: HEX.amberBright, size: 0.05 },
    { r: 4.0, a: 3.9, s: -0.16, color: HEX.gold, size: 0.06 },
    { r: 5.0, a: 2.3, s: 0.13, color: HEX.amber, size: 0.045 },
    { r: 6.1, a: 5.4, s: 0.09, color: HEX.gold, size: 0.05 },
    { r: 3.1, a: 0.3, s: -0.2, color: HEX.amberBright, size: 0.04 },
  ];
  return (
    <group rotation={[0.62, 0.16, 0]}>
      {radii.map((r, i) => (
        <mesh key={i}>
          <torusGeometry args={[r, 0.006, 6, 220]} />
          <meshBasicMaterial color={HEX.amber} transparent opacity={i % 2 ? 0.1 : 0.18} />
        </mesh>
      ))}
      {dots.map((d, i) => (
        <OrbitDot key={i} {...d} />
      ))}
      {/* magenta accent orb drifting below the monogram */}
      <mesh position={[-1.3, -2.7, 0.15]}>
        <sphereGeometry args={[0.085, 16, 16]} />
        <meshBasicMaterial color={0xff5fae} />
      </mesh>
    </group>
  );
}

export default function IdentityCore({ quality }: { quality: "high" | "mid" | "low" }) {
  const group = useRef<THREE.Group>(null);
  const step = quality === "high" ? 2 : quality === "mid" ? 3 : 4;

  useFrame(() => {
    if (!group.current) return;
    group.current.visible = scrollRef.current < 0.32;
  });

  return (
    <group ref={group} position={[2.4, 0.7, 0]}>
      <AKParticles step={step} />
      <OrbitalSystem />
      {/* warm key light angled from the upper-right beam direction */}
      <pointLight position={[1.6, 1.8, 4]} color={HEX.amber} intensity={2.6} distance={22} decay={2} />
    </group>
  );
}
