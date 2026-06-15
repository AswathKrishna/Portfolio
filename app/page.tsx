"use client";

import dynamic from "next/dynamic";
import { useLenisScroll, useDeviceQuality, usePointerTracking } from "@/lib/hooks";
import Boot from "@/components/ui/Boot";
import Cursor from "@/components/ui/Cursor";
import ScrollProgress from "@/components/ui/ScrollProgress";
import Overlay from "@/components/overlay/Overlay";
import AudioToggle from "@/components/ui/AudioToggle";
import ProjectModal from "@/components/ui/ProjectModal";

// WebGL scene is client-only and lazy-loaded so first paint stays instant.
const SceneCanvas = dynamic(() => import("@/components/scene/SceneCanvas"), {
  ssr: false,
});

export default function Home() {
  useDeviceQuality();
  useLenisScroll();
  usePointerTracking();

  return (
    <main className="relative">
      <Boot />
      <Cursor />
      <ScrollProgress />
      <SceneCanvas />
      <Overlay />
      <AudioToggle />
      <ProjectModal />
    </main>
  );
}
