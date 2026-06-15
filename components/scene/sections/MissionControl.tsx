"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import SectionGroup from "../parts/SectionGroup";
import { scrollRef } from "@/lib/store";
import { sectionProgress } from "@/lib/layout";
import { HEX } from "@/lib/theme";

// Converging data storm — particles spiral inward into the command core,
// intensifying as the visitor arrives at the finale.
const vert = /* glsl */ `
  uniform float uTime;
  uniform highp float uIntensity;
  uniform float uPixelRatio;
  attribute float aSeed;
  attribute vec3 aDir;
  varying float vR;
  void main() {
    float speed = 0.12 + aSeed * 0.16;
    float phase = fract(uTime * speed + aSeed);
    float radius = mix(9.0, 0.2, phase);
    // spiral
    float ang = phase * 9.0 + aSeed * 6.2831;
    vec3 p = aDir * radius;
    p.x += cos(ang) * radius * 0.18;
    p.y += sin(ang) * radius * 0.18;
    vR = radius;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = (1.0 + (1.0 - phase) * 3.0) * uPixelRatio * (50.0 / max(-mv.z, 0.1)) * (0.4 + uIntensity);
    gl_Position = projectionMatrix * mv;
  }
`;
const frag = /* glsl */ `
  precision highp float;
  uniform highp float uIntensity;
  varying float vR;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    if (length(uv) > 0.5) discard;
    float glow = smoothstep(9.0, 0.0, vR);
    vec3 amber = vec3(1.0, 0.72, 0.32);
    vec3 hot = vec3(1.0, 0.92, 0.7);
    vec3 col = mix(amber, hot, glow);
    float a = (0.25 + glow * 0.7) * uIntensity;
    gl_FragColor = vec4(col, a);
  }
`;

function DataStorm({ count = 2200 }: { count?: number }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const geo = useMemo(() => {
    const seeds = new Float32Array(count);
    const dirs = new Float32Array(count * 3);
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      seeds[i] = Math.random();
      const v = new THREE.Vector3().randomDirection();
      dirs.set([v.x, v.y, v.z], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    g.setAttribute("aDir", new THREE.BufferAttribute(dirs, 3));
    return g;
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uPixelRatio: { value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1 },
    }),
    []
  );

  useFrame((_, delta) => {
    if (!mat.current) return;
    const u = mat.current.uniforms;
    u.uTime.value += delta;
    const { focus } = sectionProgress(scrollRef.current, 6);
    u.uIntensity.value += (focus - u.uIntensity.value) * 0.06;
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

function CommandCore() {
  const core = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (core.current) {
      const s = 1 + Math.sin(t * 2.2) * 0.06;
      core.current.scale.setScalar(s);
      core.current.rotation.y += delta * 0.4;
      core.current.rotation.x += delta * 0.15;
    }
    if (ring.current) ring.current.rotation.z += delta * 0.3;
  });
  return (
    <group>
      <mesh ref={core}>
        <icosahedronGeometry args={[0.9, 1]} />
        <meshStandardMaterial
          color="#0a0d16"
          metalness={0.9}
          roughness={0.2}
          emissive={HEX.amber}
          emissiveIntensity={0.6}
          wireframe
        />
      </mesh>
      <group ref={ring}>
        {[1.6, 2.0].map((r, i) => (
          <mesh key={i} rotation={[Math.PI / 2 + i * 0.5, 0, 0]}>
            <torusGeometry args={[r, 0.015, 8, 120]} />
            <meshBasicMaterial color={HEX.amberBright} transparent opacity={0.6} />
          </mesh>
        ))}
      </group>
      <pointLight color={HEX.amber} intensity={6} distance={14} decay={2} />
    </group>
  );
}

export default function MissionControl({ quality }: { quality: "high" | "mid" | "low" }) {
  return (
    <SectionGroup index={6} range={1.8}>
      <CommandCore />
      <DataStorm count={quality === "high" ? 2400 : quality === "mid" ? 1300 : 600} />
      <ambientLight intensity={0.12} />
    </SectionGroup>
  );
}
