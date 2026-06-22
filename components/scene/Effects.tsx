"use client";

import {
  EffectComposer,
  Bloom,
  Vignette,
  Noise,
} from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { useApp } from "@/lib/store";
import { QUALITY } from "@/lib/theme";

export default function Effects() {
  const quality = useApp((s) => s.quality);
  const q = QUALITY[quality];

  // MSAA is enabled on the high tier so the foreground astronaut's silhouette +
  // suit detail read crisp instead of jagged; mid/low skip it for scroll perf
  // (the dark, bloom-heavy scene hides aliasing on the lighter sections anyway).
  return (
    <EffectComposer multisampling={quality === "high" ? 4 : 0} enableNormalPass={false}>
      {q.bloom ? (
        <Bloom
          intensity={quality === "high" ? 0.55 : 0.42}
          luminanceThreshold={0.32}
          luminanceSmoothing={0.9}
          mipmapBlur
          radius={0.6}
        />
      ) : (
        <></>
      )}
      {/* Chromatic aberration removed — on the dense AK ball-field it split every
          bead into hard red/cyan fringes (eye-strain). */}
      {q.grain ? (
        <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.12} />
      ) : (
        <></>
      )}
      <Vignette eskil={false} offset={0.18} darkness={0.92} />
    </EffectComposer>
  );
}
