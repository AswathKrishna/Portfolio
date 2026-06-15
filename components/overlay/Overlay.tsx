"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Beat, Reveal, SectionLabel } from "./primitives";
import {
  IDENTITY,
  PROFILE,
  EXPERIENCE,
  PROJECTS,
  SKILL_GROUPS,
  EDUCATION,
} from "@/lib/data";
import { useApp } from "@/lib/store";

// --------------------------------------------------------------------------
function RolesRotator() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((v) => (v + 1) % IDENTITY.roles.length), 2600);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="relative inline-block h-[1.3em] overflow-hidden align-bottom">
      <motion.span
        key={i}
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: "0%", opacity: 1 }}
        exit={{ y: "-100%", opacity: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="inline-block text-amber"
      >
        {IDENTITY.roles[i]}
      </motion.span>
    </span>
  );
}

// --------------------------------------------------------------------------
function ExperienceCard({ exp, idx }: { exp: (typeof EXPERIENCE)[number]; idx: number }) {
  const [open, setOpen] = useState(idx === 0);
  return (
    <Reveal delay={idx * 0.08} className="obsidian-panel p-6 md:p-7 mb-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <span
              className={`chip ${exp.type === "CURRENT" ? "amber-border text-amber" : ""}`}
            >
              {exp.type}
            </span>
            <h3 className="font-mono text-lg text-ink-white">{exp.role}</h3>
          </div>
          <div className="font-mono text-amber text-sm">{exp.company}</div>
          <div className="label-dim mt-1">
            {exp.period} · {exp.location}
          </div>
        </div>
      </div>

      <p className="body-text text-sm mt-4">{exp.summary}</p>

      {/* metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
        {exp.metrics.map((m) => (
          <div key={m.label} className="border border-white/5 rounded-lg p-3 bg-white/[0.02]">
            <div className="font-mono text-xl text-amber amber-glow">{m.value}</div>
            <div className="label-dim mt-1 leading-tight">{m.label}</div>
          </div>
        ))}
      </div>

      <button
        onClick={() => setOpen((o) => !o)}
        className="label-dim hover:text-amber transition-colors mt-5 interactive"
      >
        {open ? "− HIDE DETAILS" : "+ VIEW DETAILS"}
      </button>

      <motion.div
        initial={false}
        animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
        transition={{ duration: 0.4 }}
        className="overflow-hidden"
      >
        <ul className="mt-4 space-y-2">
          {exp.bullets.map((b, i) => (
            <li key={i} className="flex gap-3 body-text text-sm">
              <span className="text-amber mt-1">›</span>
              <span>{b}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2 mt-4">
          {exp.tech.map((t) => (
            <span key={t} className="chip">
              {t}
            </span>
          ))}
        </div>
      </motion.div>
    </Reveal>
  );
}

// --------------------------------------------------------------------------
function ProjectCard({ p, idx }: { p: (typeof PROJECTS)[number]; idx: number }) {
  const setOpenProject = useApp((s) => s.setOpenProject);
  const setCursorHover = useApp((s) => s.setCursorHover);
  return (
    <Reveal delay={idx * 0.06}>
      <button
        onClick={() => setOpenProject(p.id)}
        onMouseEnter={() => setCursorHover(true)}
        onMouseLeave={() => setCursorHover(false)}
        className="obsidian-panel p-5 text-left w-full h-full group interactive transition-transform duration-300 hover:-translate-y-1"
        style={{ borderColor: "rgba(200,208,220,0.1)" }}
      >
        <div className="flex items-center justify-between mb-3">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ background: p.accent, boxShadow: `0 0 12px ${p.accent}` }}
          />
          <span className="label-dim group-hover:text-amber transition-colors">ENTER →</span>
        </div>
        <h3 className="font-mono text-base text-ink-white mb-1">{p.title}</h3>
        <div className="label-dim mb-3">{p.tagline}</div>
        <p className="body-text text-sm line-clamp-3">{p.short}</p>
        <div className="flex flex-wrap gap-1.5 mt-4">
          {p.tech.slice(0, 4).map((t) => (
            <span key={t} className="chip text-[0.6rem]">
              {t}
            </span>
          ))}
        </div>
      </button>
    </Reveal>
  );
}

// --------------------------------------------------------------------------
export default function Overlay() {
  return (
    <div className="scroll-content">
      {/* ============ 01 IDENTITY CORE ============ */}
      <Beat id="identity">
        <SectionLabel index="01">Identity Core</SectionLabel>
        <Reveal>
          <h1 className="display text-5xl sm:text-7xl md:text-8xl text-ink-white leading-[0.95]">
            ASWATH
            <br />
            KRISHNA
          </h1>
        </Reveal>
        <Reveal delay={0.15}>
          <div className="font-mono text-lg md:text-2xl mt-6 text-ink-dim">
            <span className="text-ink-mute">&gt;</span> <RolesRotator />
          </div>
        </Reveal>
        <Reveal delay={0.3}>
          <div className="inline-flex items-center gap-2.5 mt-7 px-4 py-2 obsidian-panel whitespace-nowrap">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber opacity-60" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber" />
            </span>
            <span className="label text-[0.6rem] sm:text-[0.7rem]">{IDENTITY.status}</span>
          </div>
        </Reveal>
        <Reveal delay={0.45}>
          <div className="flex flex-wrap gap-x-8 gap-y-3 mt-9">
            {IDENTITY.stats.map((s) => (
              <div key={s.label}>
                <div className="font-mono text-sm text-amber">{s.value}</div>
                <div className="label-dim mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
        </Reveal>
        <Reveal delay={0.7}>
          <div className="label-dim mt-14 flex items-center gap-2 animate-pulse-amber">
            SCROLL TO ENTER <span className="text-amber">↓</span>
          </div>
        </Reveal>
      </Beat>

      {/* ============ 02 SYSTEM PROFILE ============ */}
      <Beat id="profile" align="right">
        <SectionLabel index="02">System Profile</SectionLabel>
        <div className="space-y-5">
          {PROFILE.lines.map((line, i) => (
            <Reveal key={i} delay={i * 0.08}>
              <p
                className={
                  i === 0
                    ? "font-sans italic text-xl md:text-2xl text-ink-white leading-relaxed"
                    : "body-text text-base"
                }
              >
                {line}
              </p>
            </Reveal>
          ))}
        </div>
        <Reveal delay={0.3}>
          <div className="flex flex-wrap gap-2 mt-7 justify-end">
            {PROFILE.pillars.map((p) => (
              <span key={p} className="chip">
                {p}
              </span>
            ))}
          </div>
        </Reveal>
      </Beat>

      {/* ============ 03 ENGINEERING JOURNEY ============ */}
      <section id="journey" className="beat section-pad">
        <div className="w-full max-w-3xl">
          <SectionLabel index="03">Engineering Journey</SectionLabel>
          <Reveal>
            <h2 className="display text-3xl md:text-4xl text-ink-white mb-8">
              Systems I&apos;ve <span className="text-amber">shipped</span>.
            </h2>
          </Reveal>
          {EXPERIENCE.map((exp, i) => (
            <ExperienceCard key={exp.company} exp={exp} idx={i} />
          ))}
        </div>
      </section>

      {/* ============ 04 PROJECT UNIVERSE ============ */}
      <section id="projects" className="beat section-pad">
        <div className="w-full max-w-5xl mx-auto">
          <SectionLabel index="04">Project Universe</SectionLabel>
          <Reveal>
            <h2 className="display text-3xl md:text-4xl text-ink-white mb-2">
              Each project is its own <span className="text-amber">world</span>.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="body-text text-sm mb-8">
              Select a world to enter its system · {PROJECTS.length} projects
            </p>
          </Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {PROJECTS.map((p, i) => (
              <ProjectCard key={p.id} p={p} idx={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ============ 05 TECH MATRIX ============ */}
      <Beat id="skills" align="center">
        <SectionLabel index="05">Tech Matrix</SectionLabel>
        <Reveal>
          <h2 className="display text-3xl md:text-4xl text-ink-white mb-3">
            A living <span className="text-amber">neural web</span> of tools.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="body-text text-sm mb-7">
            Drag to rotate the web · hover a node to fire a signal across its connections.
          </p>
        </Reveal>
        <Reveal delay={0.2}>
          <div className="flex flex-wrap gap-3 justify-center">
            {SKILL_GROUPS.map((g) => (
              <span key={g.id} className="flex items-center gap-2 chip">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ background: g.color, boxShadow: `0 0 8px ${g.color}` }}
                />
                {g.id}
              </span>
            ))}
          </div>
        </Reveal>
      </Beat>

      {/* ============ 06 KNOWLEDGE ARCHIVE ============ */}
      <section id="education" className="beat section-pad">
        <div className="w-full max-w-3xl">
          <SectionLabel index="06">Knowledge Archive</SectionLabel>
          <div className="space-y-5">
            {EDUCATION.map((edu, i) => (
              <Reveal key={edu.abbr} delay={i * 0.1}>
                <div className={`obsidian-panel p-6 ${edu.primary ? "amber-border" : ""}`}>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h3 className="font-mono text-lg text-ink-white">
                      {edu.degree} · {edu.field}
                    </h3>
                    <span className={`chip ${edu.primary ? "text-amber amber-border" : ""}`}>
                      {edu.status}
                    </span>
                  </div>
                  <div className="font-mono text-amber text-sm mt-1">{edu.school}</div>
                  <div className="label-dim mt-1">
                    {edu.period} · GPA {edu.gpa}
                  </div>
                  {edu.primary && (
                    <div className="flex flex-wrap gap-2 mt-4">
                      {edu.courses.map((c) => (
                        <span key={c} className="chip text-[0.62rem]">
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ 07 MISSION CONTROL ============ */}
      <ContactBeat />
    </div>
  );
}

// --------------------------------------------------------------------------
function ContactBeat() {
  const setCursorHover = useApp((s) => s.setCursorHover);
  const [copied, setCopied] = useState(false);

  const panels = [
    {
      label: "EMAIL",
      value: IDENTITY.links.email,
      href: `mailto:${IDENTITY.links.email}`,
      action: "copy" as const,
    },
    { label: "GITHUB", value: "github.com/AswathKrishna", href: IDENTITY.links.github },
    { label: "LINKEDIN", value: "linkedin.com/in/aswathhh", href: IDENTITY.links.linkedin },
    { label: "RESUME", value: "Download PDF", href: IDENTITY.links.resume, download: true },
  ];

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(IDENTITY.links.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  return (
    <section id="contact" className="beat section-pad">
      <div className="w-full max-w-4xl mx-auto text-center">
        <SectionLabel index="07">Mission Control</SectionLabel>
        <Reveal>
          <h2 className="display text-4xl md:text-6xl text-ink-white mb-4">
            Let&apos;s build the <span className="text-amber">next system</span>.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="body-text mb-10 max-w-xl mx-auto">
            Open to software engineering roles, AI systems work, and ambitious collaborations.
          </p>
        </Reveal>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {panels.map((p, i) => (
            <Reveal key={p.label} delay={i * 0.08}>
              <a
                href={p.href}
                target={p.href.startsWith("http") ? "_blank" : undefined}
                rel="noopener noreferrer"
                download={p.download}
                onClick={(e) => {
                  if (p.action === "copy") {
                    e.preventDefault();
                    copyEmail();
                  }
                }}
                onMouseEnter={() => setCursorHover(true)}
                onMouseLeave={() => setCursorHover(false)}
                className="obsidian-panel p-6 flex flex-col items-center gap-2 interactive group hover:-translate-y-1 transition-transform duration-300 h-full"
              >
                <span className="label group-hover:text-amber-bright transition-colors">
                  {p.label}
                </span>
                <span className="font-mono text-xs text-ink-dim break-all">
                  {p.action === "copy" && copied ? "COPIED ✓" : p.value}
                </span>
              </a>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.4}>
          <div className="label-dim mt-16 flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-white/10" />
            AK_OS · {IDENTITY.location}
            <span className="h-px w-8 bg-white/10" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
