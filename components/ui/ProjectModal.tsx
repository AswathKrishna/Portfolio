"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PROJECTS } from "@/lib/data";
import { useApp } from "@/lib/store";

export default function ProjectModal() {
  const openProject = useApp((s) => s.openProject);
  const setOpenProject = useApp((s) => s.setOpenProject);
  const project = PROJECTS.find((p) => p.id === openProject);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenProject(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpenProject]);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-center justify-center p-5 md:p-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          {/* backdrop — cinematic plunge */}
          <motion.div
            className="absolute inset-0 interactive"
            style={{ background: "rgba(3,4,8,0.82)", backdropFilter: "blur(8px)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpenProject(null)}
          />

          <motion.div
            className="relative obsidian-panel w-full max-w-3xl max-h-[88vh] overflow-y-auto interactive"
            initial={{ scale: 0.82, y: 40, opacity: 0, filter: "blur(8px)" }}
            animate={{ scale: 1, y: 0, opacity: 1, filter: "blur(0px)" }}
            exit={{ scale: 0.9, y: 20, opacity: 0, filter: "blur(6px)" }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            style={{ borderColor: `${project.accent}55` }}
          >
            {/* accent top bar */}
            <div
              className="h-1 w-full sticky top-0"
              style={{ background: project.accent, boxShadow: `0 0 24px ${project.accent}` }}
            />

            <div className="p-7 md:p-10">
              <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ background: project.accent, boxShadow: `0 0 12px ${project.accent}` }}
                    />
                    <span className="label-dim">PROJECT WORLD</span>
                    {project.suggested && (
                      <span className="label-dim opacity-60">· CONCEPT</span>
                    )}
                  </div>
                  <h2 className="display text-3xl md:text-4xl text-ink-white">{project.title}</h2>
                  <div className="font-mono text-sm mt-1" style={{ color: project.accent }}>
                    {project.tagline}
                  </div>
                </div>
                <button
                  onClick={() => setOpenProject(null)}
                  className="label-dim hover:text-amber transition-colors shrink-0 interactive"
                  aria-label="Close"
                >
                  ✕ ESC
                </button>
              </div>

              <p className="body-text mb-7">{project.short}</p>

              <div className="label mb-3">SYSTEM BREAKDOWN</div>
              <ul className="space-y-2.5 mb-8">
                {project.details.map((d, i) => (
                  <li key={i} className="flex gap-3 body-text text-sm">
                    <span style={{ color: project.accent }} className="mt-0.5">
                      ›
                    </span>
                    <span>{d}</span>
                  </li>
                ))}
              </ul>

              <div className="label mb-3">STACK</div>
              <div className="flex flex-wrap gap-2 mb-8">
                {project.tech.map((t) => (
                  <span key={t} className="chip">
                    {t}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href={project.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="interactive px-5 py-2.5 font-mono text-sm border rounded-lg hover:bg-amber/10 transition-colors"
                  style={{ borderColor: `${project.accent}66`, color: project.accent }}
                >
                  VIEW ON GITHUB →
                </a>
                {project.live && (
                  <a
                    href={project.live}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive px-5 py-2.5 font-mono text-sm border border-white/15 rounded-lg text-ink-dim hover:text-ink-white transition-colors"
                  >
                    LIVE DEMO →
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
