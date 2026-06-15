"use client";

import { ReactNode, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { scrollRef } from "@/lib/store";
import { sectionProgress, ANCHORS } from "@/lib/layout";

// Wraps a section's content, auto-culling it when the camera is far away.
export default function SectionGroup({
  index,
  range = 1.5,
  children,
}: {
  index: number;
  range?: number;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!ref.current) return;
    const { dist } = sectionProgress(scrollRef.current, index);
    ref.current.visible = Math.abs(dist) < range;
  });
  const a = ANCHORS[index];
  return (
    <group ref={ref} position={[a[0], a[1], a[2]]}>
      {children}
    </group>
  );
}
