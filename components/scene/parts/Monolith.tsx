"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox, Edges } from "@react-three/drei";
import * as THREE from "three";
import { HEX } from "@/lib/theme";

interface Props {
  width?: number;
  height?: number;
  depth?: number;
  accent?: number;
  rotate?: number;
  position?: [number, number, number];
}

// Polished obsidian slab with chrome edges + a travelling amber energy seam.
export default function Monolith({
  width = 3.2,
  height = 7,
  depth = 0.5,
  accent = HEX.amber,
  rotate = 0.12,
  position = [0, 0, 0],
}: Props) {
  const group = useRef<THREE.Group>(null);
  const seam = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (group.current) group.current.rotation.y += delta * rotate;
    if (seam.current) {
      const t = state.clock.elapsedTime;
      seam.current.position.y = (Math.sin(t * 0.6) * 0.5) * (height * 0.8);
      const m = seam.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.55 + Math.sin(t * 2.0) * 0.25;
    }
  });

  return (
    <group ref={group} position={position}>
      <RoundedBox args={[width, height, depth]} radius={0.12} smoothness={4}>
        <meshStandardMaterial
          color="#06080e"
          metalness={0.95}
          roughness={0.22}
          envMapIntensity={1.1}
        />
        <Edges threshold={12} color={accent} />
      </RoundedBox>

      {/* travelling amber energy seam across the front face */}
      <mesh ref={seam} position={[0, 0, depth / 2 + 0.01]}>
        <planeGeometry args={[width * 0.92, 0.04]} />
        <meshBasicMaterial color={accent} transparent opacity={0.6} />
      </mesh>

      {/* base glow */}
      <pointLight position={[0, -height / 2, 1.4]} color={accent} intensity={3} distance={10} decay={2} />
    </group>
  );
}
