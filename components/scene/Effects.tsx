"use client";

import {
  EffectComposer,
  Bloom,
  Vignette,
  ChromaticAberration,
  Noise,
} from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { Vector2 } from "three";
import { useMemo } from "react";
import { useApp } from "@/lib/store";
import { QUALITY } from "@/lib/theme";

export default function Effects() {
  const quality = useApp((s) => s.quality);
  const q = QUALITY[quality];
  const caOffset = useMemo(() => new Vector2(0.0006, 0.0008), []);

  return (
    <EffectComposer multisampling={quality === "high" ? 2 : 0} enableNormalPass={false}>
      {q.bloom ? (
        <Bloom
          intensity={quality === "high" ? 0.9 : 0.65}
          luminanceThreshold={0.18}
          luminanceSmoothing={0.85}
          mipmapBlur
          radius={0.72}
        />
      ) : (
        <></>
      )}
      {q.chromatic ? (
        <ChromaticAberration
          blendFunction={BlendFunction.NORMAL}
          offset={caOffset}
          radialModulation={false}
          modulationOffset={0}
        />
      ) : (
        <></>
      )}
      {q.grain ? (
        <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.42} />
      ) : (
        <></>
      )}
      <Vignette eskil={false} offset={0.18} darkness={0.92} />
    </EffectComposer>
  );
}
