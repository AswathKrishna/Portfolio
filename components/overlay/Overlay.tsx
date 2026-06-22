"use client";

import { ReactNode, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Reveal, SectionLabel } from "./primitives";
import {
  IDENTITY,
  EXPERIENCE,
  PROJECTS,
} from "@/lib/data";
import { useApp } from "@/lib/store";
import TechStackTitle from "../ui/TechStackTitle";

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
//  HERO (Identity Core) helpers — god-ray beam + stat icons
// --------------------------------------------------------------------------
function HeroLight() {
  return (
    <div className="hero-light" aria-hidden>
      <div className="hero-light__rays" />
      <div className="hero-light__glow" />
      <div className="hero-light__core" />
    </div>
  );
}

const iconProps = {
  width: 26,
  height: 26,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.4,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function IconExperience() {
  return (
    <svg {...iconProps}>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4h6v3H9z" />
      <path d="M8.6 13.4l2.4 2.4 4.4-4.9" />
    </svg>
  );
}
function IconFullStack() {
  return (
    <svg {...iconProps}>
      <path d="M12 3l9 4.8-9 4.8-9-4.8L12 3z" />
      <path d="M3 12l9 4.8 9-4.8" />
      <path d="M3 16.4l9 4.8 9-4.8" />
    </svg>
  );
}
function IconAI() {
  return (
    <svg {...iconProps}>
      <rect x="6.5" y="6.5" width="11" height="11" rx="1.6" />
      <path d="M9.5 3.5v3M14.5 3.5v3M9.5 17.5v3M14.5 17.5v3M3.5 9.5h3M3.5 14.5h3M17.5 9.5h3M17.5 14.5h3" />
      <text
        x="12"
        y="14.4"
        fontSize="6.4"
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
        fontFamily="monospace"
        fontWeight="600"
      >
        AI
      </text>
    </svg>
  );
}
function IconDistributed() {
  return (
    <svg {...iconProps}>
      <circle cx="12" cy="5" r="2.1" />
      <circle cx="5" cy="19" r="2.1" />
      <circle cx="19" cy="19" r="2.1" />
      <path d="M12 7.1v3.4M12 10.5L6.4 16.9M12 10.5l5.6 6.4" />
    </svg>
  );
}

const HERO_STATS = [
  { icon: <IconExperience />, value: "3+ YEARS", sub: "EXPERIENCE" },
  { icon: <IconFullStack />, value: "FULL STACK", sub: "ENGINEERING" },
  { icon: <IconAI />, value: "ML/AI SYSTEMS", sub: "FOCUS" },
  { icon: <IconDistributed />, value: "DISTRIBUTED", sub: "SYSTEMS" },
];

// --------------------------------------------------------------------------
const COMPANY_LOGOS: Record<string, string> = {
  Desk365: "/logos/desk365.png",
  Driveyo: "/logos/driveyo.png",
};

function ExperienceCard({ exp, idx }: { exp: (typeof EXPERIENCE)[number]; idx: number }) {
  const [open, setOpen] = useState(false);
  const setCursorHover = useApp((s) => s.setCursorHover);
  const preview = exp.bullets.slice(0, 3);
  const extra = exp.bullets.slice(3);
  const logo = COMPANY_LOGOS[exp.company];
  const start = exp.period.split(/[—–-]/)[0].trim();
  const [mon = "", yr = ""] = start.split(" ");
  const isCurrent = exp.type === "CURRENT";

  return (
    <Reveal delay={idx * 0.07} className="exp-row">
      <span className="exp-date" aria-hidden>
        <span className="exp-date__mon">{mon}</span>
        <span className="exp-date__yr">{yr}</span>
      </span>
      <span className={`exp-node${isCurrent ? " is-current" : ""}`} aria-hidden />
      <div className="exp-card interactive">
        <div className="p-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-3 min-w-0">
              {logo && (
                <span className="exp-logo shrink-0">
                  <img src={logo} alt={`${exp.company} logo`} width={38} height={38} />
                </span>
              )}
              <div className="min-w-0">
                <span className="font-mono text-[0.92rem] text-white tracking-[0.02em]">
                  {exp.company}
                </span>
                <div className="font-mono text-[0.8rem] text-white/65 mt-1">{exp.role}</div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono text-[0.66rem] text-white/70 tracking-[0.04em] leading-4">
                {exp.period}
              </div>
              <div className="font-mono text-[0.6rem] text-white/40 tracking-[0.04em] leading-4 mt-0.5">
                {exp.location}
              </div>
            </div>
          </div>

          {/* Key points — first three lines shown by default */}
          <ul className="space-y-2 mt-1">
            {preview.map((b, i) => (
              <li
                key={i}
                className="flex gap-2.5 text-[0.78rem] leading-relaxed text-white/80"
                style={{ fontFamily: "var(--font-sans)" }}
              >
                <span className="text-white/25 mt-[0.15rem] shrink-0">—</span>
                <span>{b}</span>
              </li>
            ))}
          </ul>

          {/* Expandable full breakdown — extra bullets + the full tech stack */}
          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                {extra.length > 0 && (
                  <ul className="space-y-2 pt-2">
                    {extra.map((b, i) => (
                      <li
                        key={i}
                        className="flex gap-2.5 text-[0.78rem] leading-relaxed text-white/80"
                        style={{ fontFamily: "var(--font-sans)" }}
                      >
                        <span className="text-white/25 mt-[0.15rem] shrink-0">—</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Tech stack — revealed only on expand */}
                <div className="flex flex-wrap gap-1.5 mt-4 pt-4 border-t border-white/5">
                  {exp.tech.map((t) => (
                    <span key={t} className="chip text-[0.55rem] py-0.5 px-1.5">
                      {t}
                    </span>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* See more / less */}
          {(extra.length > 0 || exp.tech.length > 0) && (
            <button
              onClick={() => setOpen((v) => !v)}
              onMouseEnter={() => setCursorHover(true)}
              onMouseLeave={() => setCursorHover(false)}
              className="exp-more interactive mt-4"
            >
              {open ? "SEE LESS" : "SEE MORE"}
              <span className="text-amber ml-1">{open ? "−" : `+${extra.length}`}</span>
            </button>
          )}
        </div>
      </div>
    </Reveal>
  );
}

// --------------------------------------------------------------------------
function ProjectCard({ p, idx }: { p: (typeof PROJECTS)[number]; idx: number }) {
  const setOpenProject = useApp((s) => s.setOpenProject);
  const setCursorHover = useApp((s) => s.setCursorHover);
  const hasLive = Boolean(p.live);

  const cardClass =
    "flat-card flex flex-col p-6 text-left w-full h-full min-h-[320px] group interactive transition-transform duration-300 hover:-translate-y-1";
  const hoverHandlers = {
    onMouseEnter: () => setCursorHover(true),
    onMouseLeave: () => setCursorHover(false),
  };

  const inner = (
    <>
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 mt-[0.4rem]"
            style={{ background: p.accent }}
          />
          <h3 className="font-mono text-base text-white leading-snug">{p.title}</h3>
        </div>
        <span
          className={
            hasLive
              ? "enter-glow shrink-0 mt-[0.15rem]"
              : "label-dim group-hover:text-amber transition-colors shrink-0 mt-[0.15rem]"
          }
        >
          ENTER →
        </span>
      </div>
      <div className="label-dim mb-3">{p.tagline}</div>
      <p className="body-text text-sm line-clamp-3">{p.short}</p>
      <div className="flex flex-wrap gap-1.5 mt-auto pt-5">
        {p.tech.slice(0, 4).map((t) => (
          <span key={t} className="chip text-[0.6rem]">
            {t}
          </span>
        ))}
      </div>
    </>
  );

  return (
    <Reveal delay={idx * 0.06}>
      {hasLive ? (
        <a
          href={p.live}
          target="_blank"
          rel="noopener noreferrer"
          className={cardClass}
          {...hoverHandlers}
        >
          {inner}
        </a>
      ) : (
        <button onClick={() => setOpenProject(p.id)} className={cardClass} {...hoverHandlers}>
          {inner}
        </button>
      )}
    </Reveal>
  );
}

// --------------------------------------------------------------------------
export default function Overlay() {
  return (
    <div className="scroll-content">
      {/* ============ 01 IDENTITY CORE ============ */}
      <section id="identity" className="beat section-pad relative">
        {/* black backing so the 3D scene doesn't show through the text column */}
        <div className="hero-scrim" aria-hidden />
        <HeroLight />
        <div className="relative z-10 w-full max-w-2xl flex flex-col justify-between min-h-[82svh]">
          {/* TOP — section label pinned to the top-left, like the photo */}
          <Reveal>
            <SectionLabel index="01">Identity Core</SectionLabel>
          </Reveal>

          {/* MIDDLE — name, role, status, stats, education */}
          <div className="py-8">
            <Reveal delay={0.05}>
              <h1 className="hero-name">
                ASWATH
                <br />
                KRISHNA
              </h1>
            </Reveal>
            <Reveal delay={0.18}>
              <div className="hero-role mt-5 text-ink-mute">
                <span className="text-ink-mute">&gt;</span> <RolesRotator />
              </div>
            </Reveal>
            <Reveal delay={0.3}>
              <div className="inline-flex items-center gap-2.5 mt-7 px-4 py-2 status-badge whitespace-nowrap">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#34d399] opacity-60" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#34d399]" />
                </span>
                <span className="label !text-white text-[0.6rem] sm:text-[0.7rem]">{IDENTITY.status}</span>
              </div>
            </Reveal>
            <Reveal delay={0.45}>
              <div className="relative mt-10 w-fit">
                <div className="hero-stats-scrim" aria-hidden />
                <div className="relative z-[1] flex items-start">
                  {HERO_STATS.map((s, i) => (
                    <div
                      key={s.sub}
                      className={`flex flex-col gap-2 ${i === 0 ? "pr-6" : "px-6"} ${
                        i > 0 ? "border-l border-white/10" : ""
                      }`}
                    >
                      <span className="text-amber">{s.icon}</span>
                      <span className="hero-stat-value">{s.value}</span>
                      <span className="label-dim">{s.sub}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
            <Reveal delay={0.6}>
              <div className="mt-10">
                <div className="font-mono text-sm text-amber tracking-[0.08em]">CSULB • MS CS</div>
                <div className="label-dim mt-1.5">EDUCATION</div>
              </div>
            </Reveal>
          </div>

          {/* BOTTOM — scroll cue pinned to the bottom-left */}
          <Reveal delay={0.75}>
            <div className="label-dim flex items-center gap-3 animate-pulse-amber">
              SCROLL TO EXPLORE <span className="text-amber">↓</span>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ 02 ENGINEERING JOURNEY ============ */}
      <section id="journey" className="beat section-pad">
        <div className="w-full max-w-[52rem]">
          <SectionLabel index="02">Engineering Journey</SectionLabel>
          <Reveal>
            <h2 className="display text-xl md:text-2xl text-white mb-5">
              Work Experience
            </h2>
          </Reveal>
          <div className="exp-timeline">
            {EXPERIENCE.map((exp, i) => (
              <ExperienceCard key={`${exp.company}-${exp.period}`} exp={exp} idx={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ============ 03 PROJECT UNIVERSE ============ */}
      {/* Cards are pushed to the right half so the floating 3D astronaut owns
          the left side of the section (.beat is a flex row → ml-auto). */}
      <section id="projects" className="beat section-pad">
        <div className="w-full max-w-5xl mx-auto lg:max-w-4xl lg:ml-auto lg:mr-0">
          <SectionLabel index="03">Project Universe</SectionLabel>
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

      {/* ============ 04 TECH STACK ============ */}
      {/* The keyboard + per-key detail float in the 3D scene (TechKeyboard3D);
          the centred heading is a fixed overlay that fades in with the section.
          This empty beat holds the scroll runway so the 6-section scroll→camera
          mapping stays aligned. */}
      <TechStackTitle />
      <section id="skills" className="beat" aria-hidden />

      {/* ============ 05 MISSION CONTROL ============ */}
      <ContactBeat />
    </div>
  );
}

// --------------------------------------------------------------------------
//  CONTACT — channel logos for the Mission Control panels (filled brand marks)
// --------------------------------------------------------------------------
function IconEmail() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
    </svg>
  );
}
function IconGithub() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 .5C5.37.5 0 5.78 0 12.292c0 5.211 3.438 9.63 8.205 11.188.6.111.82-.254.82-.567 0-.28-.011-1.022-.016-2.005-3.338.711-4.042-1.582-4.042-1.582-.546-1.361-1.333-1.725-1.333-1.725-1.09-.731.083-.716.083-.716 1.205.082 1.84 1.215 1.84 1.215 1.07 1.803 2.808 1.282 3.495.981.108-.763.417-1.282.76-1.577-2.665-.295-5.466-1.309-5.466-5.827 0-1.287.465-2.339 1.235-3.164-.135-.295-.54-1.485.105-3.095 0 0 1.005-.31 3.3 1.209.96-.262 1.98-.392 3-.398 1.02.006 2.04.136 3 .398 2.28-1.519 3.285-1.209 3.285-1.209.645 1.61.24 2.8.12 3.095.765.825 1.23 1.877 1.23 3.164 0 4.53-2.805 5.527-5.475 5.817.42.354.81 1.077.81 2.182 0 1.578-.015 2.846-.015 3.229 0 .315.21.689.825.567C20.565 21.917 24 17.495 24 12.292 24 5.78 18.627.5 12 .5z" />
    </svg>
  );
}
function IconLinkedin() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}
function IconResume() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" />
    </svg>
  );
}

interface ContactPanel {
  label: string;
  icon: ReactNode;
  href: string;
  download?: boolean;
  aria: string;
}

// --------------------------------------------------------------------------
function ContactBeat() {
  const setCursorHover = useApp((s) => s.setCursorHover);

  const panels: ContactPanel[] = [
    {
      label: "EMAIL",
      icon: <IconEmail />,
      // mailto: → opens the visitor's default mail client with this address
      // already in the To: field, instead of copying it to the clipboard.
      href: `mailto:${IDENTITY.links.email}`,
      aria: `Send an email to ${IDENTITY.links.email}`,
    },
    { label: "GITHUB", icon: <IconGithub />, href: IDENTITY.links.github, aria: "GitHub profile" },
    { label: "LINKEDIN", icon: <IconLinkedin />, href: IDENTITY.links.linkedin, aria: "LinkedIn profile" },
    { label: "RESUME", icon: <IconResume />, href: IDENTITY.links.resume, download: true, aria: "Download résumé PDF" },
  ];

  return (
    <section id="contact" className="beat section-pad">
      <div className="w-full max-w-4xl mx-auto text-center">
        <SectionLabel index="05">Mission Control</SectionLabel>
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

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {panels.map((p, i) => {
            const borderColors = ["#ffb347", "#ffc46b", "#ffd27f", "#7fd1ff"];
            const borderColor = borderColors[i];
            return (
              <Reveal key={p.label} delay={i * 0.08} className="h-full">
                <a
                  href={p.href}
                  target={p.href.startsWith("http") ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  download={p.download}
                  aria-label={p.aria}
                  className="group interactive transition-all duration-300"
                  style={{
                    border: `2px solid ${borderColor}20`,
                    borderRadius: "12px",
                    padding: "2rem 1.5rem",
                    minHeight: "168px",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "1rem",
                    position: "relative",
                    overflow: "hidden",
                  }}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget;
                    el.style.borderColor = borderColor + "80";
                    el.style.background = `${borderColor}10`;
                    setCursorHover(true);
                  }}
                  onMouseLeave={(e) => {
                    const el = e.currentTarget;
                    el.style.borderColor = borderColor + "20";
                    el.style.background = "transparent";
                    setCursorHover(false);
                  }}
                >
                  <span
                    className="transition-transform duration-300 group-hover:scale-110"
                    style={{ color: borderColor, lineHeight: 0 }}
                  >
                    {p.icon}
                  </span>
                  <span className="label group-hover:text-amber-bright transition-colors">
                    {p.label}
                  </span>
                </a>
              </Reveal>
            );
          })}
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
