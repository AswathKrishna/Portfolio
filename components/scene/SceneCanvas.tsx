"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer, AdaptiveDpr, Preload } from "@react-three/drei";
import { useApp } from "@/lib/store";
import { QUALITY, HEX, FOG } from "@/lib/theme";

import CameraRig from "./CameraRig";
import Effects from "./Effects";
import AmbientParticles from "./AmbientParticles";

import IdentityCore from "./sections/IdentityCore";
import SystemProfile from "./sections/SystemProfile";
import JourneyTimeline from "./sections/JourneyTimeline";
import ProjectsField from "./sections/ProjectsField";
import SkillsWeb from "./sections/SkillsWeb";
import EducationArchive from "./sections/EducationArchive";
import MissionControl from "./sections/MissionControl";

export default function SceneCanvas() {
  const quality = useApp((s) => s.quality);
  const q = QUALITY[quality];

  return (
    <div className="scene-stage">
      <Canvas
        dpr={q.dpr}
        camera={{ position: [0, 0.4, 9.5], fov: 55, near: 0.1, far: 320 }}
        gl={{
          antialias: false,
          alpha: false,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
        }}
        frameloop="always"
      >
        <color attach="background" args={[0x05060a]} />
        <fog attach="fog" args={[FOG.color, 6, 46]} />

        <Suspense fallback={null}>
          {/* Procedural studio environment for obsidian/chrome reflections
              — no external HDR assets (keeps it fast + offline-safe). */}
          <Environment resolution={quality === "low" ? 64 : 256} frames={1}>
            <Lightformer
              intensity={2.2}
              color="#ffb347"
              position={[0, 4, -6]}
              scale={[10, 6, 1]}
            />
            <Lightformer
              intensity={1.1}
              color="#7fd1ff"
              position={[-6, -2, 4]}
              scale={[8, 4, 1]}
            />
            <Lightformer
              intensity={0.8}
              color="#c8d0dc"
              position={[6, 2, 4]}
              scale={[6, 6, 1]}
            />
          </Environment>

          <ambientLight intensity={0.18} color={HEX.chrome} />
          <directionalLight position={[5, 8, 6]} intensity={0.6} color={HEX.amber} />

          <AmbientParticles count={q.particles} />

          <IdentityCore quality={quality} />
          <SystemProfile quality={quality} />
          <JourneyTimeline />
          <ProjectsField />
          <SkillsWeb quality={quality} />
          <EducationArchive quality={quality} />
          <MissionControl quality={quality} />

          <CameraRig />
          <Preload all />
        </Suspense>

        <Effects />
        <AdaptiveDpr pixelated />
      </Canvas>
    </div>
  );
}
