"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const vert = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aScale;
  attribute float aSeed;
  varying float vSeed;
  varying float vTwinkle;

  void main() {
    vSeed = aSeed;
    vec3 p = position;

    // extremely slow drift — barely perceptible
    float t = uTime * 0.018;
    p.x += sin(t + aSeed * 6.2831) * 0.3;
    p.y += cos(t * 0.7 + aSeed * 6.2831) * 0.25;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float dist = -mv.z;

    // slow, gentle twinkle
    vTwinkle = 0.5 + 0.5 * sin(uTime * 0.6 + aSeed * 20.0);

    gl_PointSize = min(aScale * uPixelRatio * (42.0 / max(dist, 0.1)), 3.5);
    gl_Position = projectionMatrix * mv;
  }
`;

const frag = /* glsl */ `
  precision mediump float;
  varying float vSeed;
  varying float vTwinkle;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float alpha = smoothstep(0.5, 0.0, d);

    // mostly silver-white depth stars, rare amber spark
    vec3 silver = vec3(0.72, 0.78, 0.88);
    vec3 amber  = vec3(1.0, 0.72, 0.32);
    vec3 col = mix(silver, amber, step(0.92, vSeed));

    // very faint — just depth texture, not a feature
    alpha *= 0.04 + vTwinkle * 0.07;
    gl_FragColor = vec4(col, alpha);
  }
`;

export default function AmbientParticles({ count }: { count: number }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      // spread across the whole travel corridor (now ~320 units deep)
      positions[i * 3 + 0] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 34;
      positions[i * 3 + 2] = 14 - Math.random() * 360;
      scales[i] = 0.18 + Math.random() * 0.5;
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
      uPixelRatio: { value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1 },
    }),
    []
  );

  useFrame((_, delta) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value += delta;
  });

  return (
    <points geometry={geo} frustumCulled={false}>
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
