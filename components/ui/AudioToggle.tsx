"use client";

import { useEffect } from "react";
import { useApp } from "@/lib/store";
import { getAudio } from "@/lib/audio";

export default function AudioToggle() {
  const audioOn = useApp((s) => s.audioOn);
  const toggleAudio = useApp((s) => s.toggleAudio);
  const booted = useApp((s) => s.booted);

  useEffect(() => {
    const a = getAudio();
    if (audioOn) a.start();
    else a.stop();
  }, [audioOn]);

  if (!booted) return null;

  return (
    <button
      onClick={() => {
        getAudio().blip(audioOn ? 440 : 660);
        toggleAudio();
      }}
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-2.5 obsidian-panel interactive group"
      aria-label={audioOn ? "Mute ambient sound" : "Enable ambient sound"}
    >
      {/* animated equalizer bars */}
      <span className="flex items-end gap-[3px] h-4">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="w-[2px] bg-amber rounded-full origin-bottom"
            style={{
              height: audioOn ? "100%" : "30%",
              animation: audioOn ? `eq 0.9s ${i * 0.12}s ease-in-out infinite alternate` : "none",
              opacity: audioOn ? 1 : 0.4,
            }}
          />
        ))}
      </span>
      <span className="label-dim group-hover:text-amber transition-colors hidden sm:inline">
        {audioOn ? "SOUND ON" : "SOUND OFF"}
      </span>
    </button>
  );
}
