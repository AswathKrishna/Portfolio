"use client";

import SectionGroup from "../parts/SectionGroup";

// Mission Control (finale). The 3D command-core centrepiece has been removed —
// the closing section now reads as the HTML contact panels over the shared
// starfield, exactly like every other section. A faint ambient light is kept as
// a base in case future 3D content is dropped into this group.
export default function MissionControl(_: { quality: "high" | "mid" | "low" }) {
  return (
    <SectionGroup index={4} range={1.8}>
      <ambientLight intensity={0.12} />
    </SectionGroup>
  );
}
