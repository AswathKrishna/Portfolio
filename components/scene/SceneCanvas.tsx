"use client";

import { Suspense, useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Lightformer, AdaptiveDpr, Preload } from "@react-three/drei";
import { useApp, regressRef } from "@/lib/store";
import { QUALITY, HEX, FOG } from "@/lib/theme";

import CameraRig from "./CameraRig";
import Effects from "./Effects";
import AmbientParticles from "./AmbientParticles";
import Starfield from "./Starfield";

import IdentityCore from "./sections/IdentityCore";
import JourneyTimeline from "./sections/JourneyTimeline";
import FloatingAstronaut from "./sections/FloatingAstronaut";
import TechKeyboard3D from "./sections/TechKeyboard3D";
import MissionControl from "./sections/MissionControl";

// Publishes r3f's performance.regress() to a module ref so the Lenis scroll
// handler (which lives outside the Canvas) can trigger a temporary DPR drop.
function PerfBridge() {
  const regress = useThree((s) => s.performance.regress);
  useEffect(() => {
    regressRef.current = regress;
    return () => {
      regressRef.current = () => {};
    };
  }, [regress]);
  return null;
}

export default function SceneCanvas() {
  const quality = useApp((s) => s.quality);
  const qualityResolved = useApp((s) => s.qualityResolved);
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
        // regress() drops performance.current to `min` for `debounce` ms; paired
        // with <AdaptiveDpr> below this halves rendered pixels while scrolling.
        performance={{ min: 0.5, max: 1, debounce: 220 }}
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
          {/* Neutral cool key (was amber): the global warm directional was tinting
              the Tech-Stack laptop's silver gold. Sections that should read warm
              (hero monogram, astronaut) carry their own amber point lights + the
              amber Environment, so they keep their glow without this one warming
              the metal. */}
          <directionalLight position={[5, 8, 6]} intensity={0.6} color={HEX.chrome} />

          <AmbientParticles count={q.particles} />
          {/* Visible star-dots for every section except the hero — fade in as
              the camera leaves section 01 and stay lit down the corridor. */}
          <Starfield quality={quality} />

          <IdentityCore quality={quality} />
          <JourneyTimeline />
          {quality !== "low" && <FloatingAstronaut quality={quality} />}
          {/* Section 04 (Tech Stack) — a real mechanical keyboard floating in
              space; press a key to reveal that tech in the floating panel. */}
          <TechKeyboard3D quality={quality} />
          <MissionControl quality={quality} />

          <CameraRig />
          <Preload all />
        </Suspense>

        <Effects />
        <AdaptiveDpr pixelated />
        <PerfBridge />
      </Canvas>
    </div>
  );
}
