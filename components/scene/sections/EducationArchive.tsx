"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";
import SectionGroup from "../parts/SectionGroup";
import Monolith from "../parts/Monolith";
import Shards from "../parts/Shards";
import { HEX } from "@/lib/theme";

// Knowledge-node halo: course nodes orbiting the archive, linked to the core.
function CourseNodes({ count = 8 }: { count?: number }) {
  const group = useRef<THREE.Group>(null);
  const nodes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        const r = 4.6;
        return new THREE.Vector3(Math.cos(a) * r, (Math.random() - 0.5) * 4, Math.sin(a) * r);
      }),
    [count]
  );
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.1;
  });
  return (
    <group ref={group}>
      {nodes.map((p, i) => (
        <group key={i}>
          <mesh position={p}>
            <icosahedronGeometry args={[0.18, 0]} />
            <meshBasicMaterial color={HEX.amberBright} />
          </mesh>
          <line>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                args={[new Float32Array([0, 0, 0, p.x, p.y, p.z]), 3]}
              />
            </bufferGeometry>
            <lineBasicMaterial color={HEX.amber} transparent opacity={0.22} />
          </line>
        </group>
      ))}
    </group>
  );
}

export default function EducationArchive({ quality }: { quality: "high" | "mid" | "low" }) {
  return (
    <SectionGroup index={5} range={1.6}>
      {/* CSULB hero monolith */}
      <Float speed={1} rotationIntensity={0.12} floatIntensity={0.4}>
        <Monolith width={3.2} height={7.4} depth={0.5} accent={HEX.amber} rotate={0.09} />
      </Float>

      {/* KCT satellite shard (secondary) */}
      <Float speed={1.3} rotationIntensity={0.3} floatIntensity={0.6}>
        <Monolith
          width={1.5}
          height={3}
          depth={0.3}
          accent={HEX.ice}
          rotate={0.18}
          position={[5.5, -1.2, -2]}
        />
      </Float>

      <CourseNodes count={quality === "low" ? 6 : 8} />
      <Shards count={quality === "low" ? 18 : 36} radius={8} height={9} color={HEX.gold} />
      <ambientLight intensity={0.15} />
    </SectionGroup>
  );
}
