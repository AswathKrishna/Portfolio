"use client";

import { Float } from "@react-three/drei";
import SectionGroup from "../parts/SectionGroup";
import Monolith from "../parts/Monolith";
import Shards from "../parts/Shards";
import { HEX } from "@/lib/theme";

export default function SystemProfile({ quality }: { quality: "high" | "mid" | "low" }) {
  return (
    <SectionGroup index={1}>
      <Float speed={1.1} rotationIntensity={0.15} floatIntensity={0.4}>
        <Monolith width={3.4} height={7.6} depth={0.55} accent={HEX.amber} rotate={0.1} />
      </Float>
      <Shards count={quality === "low" ? 22 : 48} radius={7} height={9} color={HEX.chrome} />
      <ambientLight intensity={0.15} />
    </SectionGroup>
  );
}
