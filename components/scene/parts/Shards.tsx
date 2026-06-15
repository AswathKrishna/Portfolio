"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { HEX } from "@/lib/theme";

interface ShardData {
  base: THREE.Vector3;
  phase: number;
  speed: number;
  spin: number;
  amp: number;
}

// Small glowing fragments drifting in a volume — "code / data shards".
export default function Shards({
  count = 40,
  radius = 6,
  height = 8,
  color = HEX.chrome,
}: {
  count?: number;
  radius?: number;
  height?: number;
  color?: number;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const data = useMemo<ShardData[]>(() => {
    const arr: ShardData[] = [];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = radius * (0.4 + Math.random() * 0.9);
      arr.push({
        base: new THREE.Vector3(
          Math.cos(a) * r,
          (Math.random() - 0.5) * height,
          Math.sin(a) * r
        ),
        phase: Math.random() * Math.PI * 2,
        speed: 0.2 + Math.random() * 0.5,
        spin: (Math.random() - 0.5) * 0.8,
        amp: 0.3 + Math.random() * 0.6,
      });
    }
    return arr;
  }, [count, radius, height]);

  useFrame((state) => {
    if (!mesh.current) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const d = data[i];
      dummy.position.set(
        d.base.x + Math.sin(t * d.speed + d.phase) * d.amp,
        d.base.y + Math.cos(t * d.speed * 0.7 + d.phase) * d.amp,
        d.base.z + Math.sin(t * d.speed * 0.5 + d.phase) * d.amp
      );
      dummy.rotation.set(t * d.spin * 0.3, t * d.spin, d.phase);
      const s = 0.18 + ((i % 5) * 0.05);
      dummy.scale.set(s, s * 0.35, 1);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial color={color} transparent opacity={0.45} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}
