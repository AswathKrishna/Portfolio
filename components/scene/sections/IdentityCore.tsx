"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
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
  const SX = 6.4; // world width (leaves margin so AK reads as a unit)
  const SY = 3.2;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const a = data[(y * w + x) * 4];
      if (a > 130) {
        const jx = (Math.random() - 0.5) * 0.04;
        const jy = (Math.random() - 0.5) * 0.04;
        pts.push(
          (x / w - 0.5) * SX + jx,
          -(y / h - 0.5) * SY + jy,
          (Math.random() - 0.5) * 0.5
        );
      }
    }
  }
  return new Float32Array(pts);
}

const vert = /* glsl */ `
  uniform float uTime;
  uniform float uAssemble;
  uniform vec3 uPointer;
  uniform float uPixelRatio;
  attribute vec3 aScatter;
  attribute float aSeed;
  varying float vSeed;
  varying float vGlow;

  void main() {
    vSeed = aSeed;
    vec3 tpos = position;
    tpos += 0.045 * sin(uTime * 2.0 + aSeed * 24.0);

    vec3 pos = mix(aScatter, tpos, uAssemble);

    // liquid-metal bulge toward cursor (tight, localized)
    float dx = pos.x - uPointer.x;
    float dy = pos.y - uPointer.y;
    float d2 = dx * dx + dy * dy;
    float bulge = exp(-d2 * 1.15) * uAssemble;
    pos.z += bulge * 1.7;
    pos.xy += normalize(vec2(dx, dy) + 1e-4) * bulge * 0.5;
    vGlow = bulge;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = (aSeed * 0.7 + 1.1) * uPixelRatio * (48.0 / max(-mv.z, 0.1));
    gl_Position = projectionMatrix * mv;
  }
`;

const frag = /* glsl */ `
  precision highp float;
  varying float vSeed;
  varying float vGlow;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.0, d);
    vec3 chrome = vec3(0.90, 0.93, 1.0);
    vec3 amber = vec3(1.0, 0.74, 0.34);
    vec3 col = mix(chrome, amber, clamp(vGlow * 1.6 + step(0.78, vSeed), 0.0, 1.0));
    gl_FragColor = vec4(col, a);
  }
`;

function AKParticles({ step }: { step: number }) {
  const mat = useRef<THREE.ShaderMaterial>(null);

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
      uPointer: { value: new THREE.Vector3(99, 99, 0) },
      uPixelRatio: {
        value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1,
      },
    }),
    []
  );

  useFrame((_, delta) => {
    if (!mat.current) return;
    // Drive the material's OWN uniforms — the captured object is not always the
    // same reference the GLSL program reads from.
    const u = mat.current.uniforms;
    u.uTime.value += delta;
    const { enter, dist } = sectionProgress(scrollRef.current, 0);
    // assemble at entry, dissolve as we fly through and past
    const dissolve = 1 - THREE.MathUtils.smoothstep(dist, 0.35, 1.05);
    u.uAssemble.value += (enter * dissolve - u.uAssemble.value) * 0.06;
    // Map pointer onto the AK plane — but park it far away until the user
    // actually moves the cursor, so the resting AK isn't bulged at its center.
    const tx = pointerActive.current ? pointerRef.current.x * 4.8 : 999;
    const ty = pointerActive.current ? pointerRef.current.y * 2.7 : 999;
    u.uPointer.value.x += (tx - u.uPointer.value.x) * 0.1;
    u.uPointer.value.y += (ty - u.uPointer.value.y) * 0.1;
  });

  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        vertexShader={vert}
        fragmentShader={frag}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// Single slow-rotating ring — gives the AK an orbital halo without noise
function DataRing() {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (!mesh.current) return;
    mesh.current.rotation.z += delta * 0.08;
    mesh.current.rotation.x += delta * 0.025;
  });
  return (
    <mesh ref={mesh} rotation={[Math.PI / 2.2, 0.2, 0]}>
      <torusGeometry args={[5.6, 0.013, 8, 160]} />
      <meshBasicMaterial color={HEX.amber} transparent opacity={0.28} />
    </mesh>
  );
}

export default function IdentityCore({ quality }: { quality: "high" | "mid" | "low" }) {
  const group = useRef<THREE.Group>(null);
  const step = quality === "high" ? 2 : quality === "mid" ? 3 : 5;

  useFrame(() => {
    if (!group.current) return;
    group.current.visible = scrollRef.current < 0.32;
  });

  return (
    <group ref={group} position={[2.4, 1.5, 0]}>
      <AKParticles step={step} />
      <DataRing />
      <pointLight position={[0, 0, 4]} color={HEX.amber} intensity={5} distance={18} decay={2} />
    </group>
  );
}
