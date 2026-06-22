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
    if (!audioOn) {
      a.stop();
      return;
    }
    // Try to start immediately — succeeds if a user gesture has already
    // occurred (e.g. the user clicked SKIP on the boot screen). Browsers
    // otherwise leave the AudioContext suspended until the first gesture, so
    // also arm a one-shot listener that kicks the music in on first interaction.
    a.start();
    const kick = () => a.start();
    const opts: AddEventListenerOptions = { once: true };
    window.addEventListener("pointerdown", kick, opts);
    window.addEventListener("keydown", kick, opts);
    window.addEventListener("touchstart", kick, opts);
    return () => {
      window.removeEventListener("pointerdown", kick);
      window.removeEventListener("keydown", kick);
      window.removeEventListener("touchstart", kick);
    };
  }, [audioOn]);

  if (!booted) return null;

  return (
    <button
      onClick={() => {
        getAudio().blip(audioOn ? 440 : 660);
        toggleAudio();
      }}
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-2.5 obsidian-panel interactive group"
      style={{ background: "linear-gradient(160deg, #050507, #000000)" }}
      aria-label={audioOn ? "Turn music off" : "Turn music on"}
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
        {audioOn ? "MUSIC ON" : "MUSIC OFF"}
      </span>
    </button>
  );
}
