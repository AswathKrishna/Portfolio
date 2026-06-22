"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { scrollRef } from "@/lib/store";
import { smoothstep } from "@/lib/layout";

// ---------------------------------------------------------------------------
//  STARFIELD — small white star-dots for every section EXCEPT the first.
//
//  The hero (section 01) keeps its own look (AK monogram, orbital rings, sun
//  flare), so the stars fade IN as the camera leaves the hero and then stay lit
//  the whole way down the fly-through corridor. Just dots — no nebula tint.
// ---------------------------------------------------------------------------

// World-space band the stars live in — spans from just past the hero (z≈-44)
// through the final mission-control anchor (z=-320), with margin so the last
// section still has a full field ahead of the camera.
const Z_NEAR = -44;
const Z_FAR = -360;
const SPREAD_X = 104;
const SPREAD_Y = 66;

const STAR_COUNT: Record<"high" | "mid" | "low", number> = {
  high: 3200,
  mid: 1800,
  low: 900,
};

const vert = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aScale;
  attribute float aSeed;
  varying float vSeed;
  varying float vTw;
  varying float vFog;

  void main() {
    vSeed = aSeed;
    // near-static field; a gentle twinkle with a high floor so stars stay bright.
    vTw = 0.85 + 0.15 * sin(uTime * (0.4 + aSeed) + aSeed * 30.0);

    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float dist = -mv.z;

    // Match the scene fog (far 46): stars emerge from the haze as the camera
    // approaches and dissolve into the dark before the fog plane.
    vFog = 1.0 - smoothstep(16.0, 46.0, dist);

    // small, crisp dots — capped so a star the camera flies past never streaks.
    gl_PointSize = min(aScale * uPixelRatio * (104.0 / max(dist, 0.1)), 3.6);
    gl_Position = projectionMatrix * mv;
  }
`;

const frag = /* glsl */ `
  precision mediump float;
  uniform float uFade;
  varying float vSeed;
  varying float vTw;
  varying float vFog;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.0, d);

    // crisp white star with a whisper of per-bead warm/cool variation
    vec3 col = mix(vec3(0.92, 0.95, 1.0), vec3(1.0, 0.97, 0.90), step(0.62, vSeed));

    // brighter field: high base intensity + a bright-white core hotspot, so the
    // dots read clearly against the dark void (additive blending).
    float a = core * vTw * vFog * uFade * (1.15 + 0.55 * vSeed);
    col += core * core * 0.35; // extra white punch in the centre of each dot
    gl_FragColor = vec4(col, a);
  }
`;

export default function Starfield({
  quality,
}: {
  quality: "high" | "mid" | "low";
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const fadeRef = useRef(0);
  const count = STAR_COUNT[quality];

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * SPREAD_X;
      positions[i * 3 + 1] = (Math.random() - 0.5) * SPREAD_Y;
      positions[i * 3 + 2] = Z_NEAR + Math.random() * (Z_FAR - Z_NEAR);
      scales[i] = 0.55 + Math.random() * 1.1;
      seeds[i] = Math.random();
    }
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    return g;
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uFade: { value: 0 },
      uPixelRatio: {
        value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1,
      },
    }),
    []
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    // Off through the hero (section 01), full everywhere after it — including the
    // finale (Mission Control), so the closing section keeps the same starfield
    // backdrop as every other section.
    const target = smoothstep(0.08, 0.18, scrollRef.current);
    // Temporal smoothing so a fast scroll never snaps the field on.
    fadeRef.current += (target - fadeRef.current) * (1 - Math.exp(-7 * dt));

    if (matRef.current) {
      matRef.current.uniforms.uTime.value += delta;
      matRef.current.uniforms.uFade.value = fadeRef.current;
    }
  });

  return (
    <points geometry={geo} frustumCulled={false} renderOrder={-3}>
      <shaderMaterial
        ref={matRef}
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
