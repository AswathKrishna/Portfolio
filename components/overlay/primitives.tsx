"use client";

import { ReactNode, useRef } from "react";
import { motion, useInView } from "framer-motion";

export function SectionLabel({ index, children }: { index: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <span className="h-px w-8 bg-amber/60" />
      <span className="label">{children}</span>
      <span className="label-dim">/ {index}</span>
    </div>
  );
}

export function Reveal({
  children,
  delay = 0,
  y = 24,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-12% 0px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function Beat({
  id,
  align = "left",
  children,
}: {
  id: string;
  align?: "left" | "center" | "right";
  children: ReactNode;
}) {
  const justify =
    align === "center" ? "justify-center text-center" : align === "right" ? "justify-end" : "justify-start";
  return (
    <section id={id} className="beat section-pad">
      <div className={`w-full flex ${justify}`}>
        <div className={align === "center" ? "max-w-3xl" : "max-w-2xl"}>{children}</div>
      </div>
    </section>
  );
}
