"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { HEX } from "@/lib/theme";

interface Shape {
  pos: THREE.Vector3;
  rot: THREE.Euler;
  spin: THREE.Vector3;
  scale: number;
  kind: number;
}

// Distant slowly-rotating wireframe structures that give the corridor depth.
export default function AmbientField({ count = 18 }: { count?: number }) {
  const group = useRef<THREE.Group>(null);

  const shapes = useMemo<Shape[]>(() => {
    const arr: Shape[] = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        pos: new THREE.Vector3(
          (Math.random() - 0.5) * 46,
          (Math.random() - 0.5) * 26,
          8 - Math.random() * 205
        ),
        rot: new THREE.Euler(Math.random() * 6.28, Math.random() * 6.28, 0),
        spin: new THREE.Vector3(
          (Math.random() - 0.5) * 0.12,
          (Math.random() - 0.5) * 0.12,
          (Math.random() - 0.5) * 0.06
        ),
        scale: 0.8 + Math.random() * 2.4,
        kind: Math.floor(Math.random() * 3),
      });
    }
    return arr;
  }, [count]);

  const geos = useMemo(
    () => [
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.OctahedronGeometry(1, 0),
      new THREE.TorusGeometry(1, 0.32, 8, 18),
    ],
    []
  );

  useFrame((_, delta) => {
    if (!group.current) return;
    group.current.children.forEach((child, i) => {
      const s = shapes[i];
      child.rotation.x += s.spin.x * delta;
      child.rotation.y += s.spin.y * delta;
      child.rotation.z += s.spin.z * delta;
    });
  });

  return (
    <group ref={group}>
      {shapes.map((s, i) => (
        <mesh
          key={i}
          position={s.pos}
          rotation={s.rot}
          scale={s.scale}
          geometry={geos[s.kind]}
        >
          <meshBasicMaterial
            color={s.kind === 2 ? HEX.amberDeep : HEX.chrome}
            wireframe
            transparent
            opacity={s.kind === 2 ? 0.18 : 0.1}
          />
        </mesh>
      ))}
    </group>
  );
}
