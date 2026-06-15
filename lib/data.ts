// ============================================================================
//  AK_OS — CONTENT LAYER
//  Single source of truth for every section of the experience.
// ============================================================================

export const IDENTITY = {
  name: "ASWATH KRISHNA",
  initials: "AK",
  roles: [
    "Software Engineer",
    "MS Computer Science Candidate",
    "Full Stack Developer",
    "AI Systems Builder",
  ],
  status: "AVAILABLE FOR OPPORTUNITIES",
  location: "Long Beach, California",
  stats: [
    { label: "Experience", value: "2+ Years" },
    { label: "Discipline", value: "Full Stack Engineering" },
    { label: "Focus", value: "AI Systems" },
    { label: "Specialty", value: "Distributed Systems" },
    { label: "Education", value: "CSULB · MS CS" },
  ],
  links: {
    github: "https://github.com/AswathKrishna",
    linkedin: "https://www.linkedin.com/in/aswathhh",
    email: "aswathkrishna08@gmail.com",
    resume: "/resume.pdf",
  },
} as const;

// ---------------------------------------------------------------------------
//  SYSTEM PROFILE (Section 2)
// ---------------------------------------------------------------------------
export const PROFILE = {
  // Cinematic-narrator voice
  lines: [
    "Every system begins with a single signal.",
    "I'm Aswath Krishna — a software engineer and master's student who builds at the intersection of scalable systems, AI-powered applications, and distributed computing.",
    "My work spans frontend architecture, backend engineering, AI integration, database optimization, and native mobile development.",
    "I turn ambiguous problems into resilient, production-grade systems — and ship them.",
  ],
  pillars: [
    "Frontend Architecture",
    "Backend Engineering",
    "AI Integration",
    "Database Optimization",
    "Distributed Systems",
    "Mobile Development",
  ],
} as const;

// ---------------------------------------------------------------------------
//  ENGINEERING JOURNEY (Section 3)
// ---------------------------------------------------------------------------
export interface Metric {
  value: string;
  label: string;
}
export interface ExperienceEntry {
  company: string;
  role: string;
  period: string;
  location: string;
  type: string;
  summary: string;
  metrics: Metric[];
  bullets: string[];
  tech: string[];
  glyph: "sphere" | "structure";
}

export const EXPERIENCE: ExperienceEntry[] = [
  {
    company: "Driveyo",
    role: "Software Engineer Intern",
    period: "Jan 2026 — Present",
    location: "Los Angeles, CA · Remote",
    type: "CURRENT",
    glyph: "sphere",
    summary:
      "Building scalable full-stack applications and leading AI API integration for an automotive-tech platform.",
    metrics: [
      { value: "35%", label: "UI Responsiveness" },
      { value: "40%", label: "Latency Reduction" },
      { value: "25%", label: "API Cost Reduction" },
      { value: "99.9%", label: "Uptime" },
      { value: "15%", label: "NLP Accuracy" },
    ],
    bullets: [
      "Improved UI responsiveness 35% via React component optimization and performance profiling.",
      "Cut data-retrieval latency 40% through SQL query optimization, indexing, and schema design.",
      "Maintained 99.9% uptime across production supporting 10,000+ user records with JWT auth, RBAC, and CRUD.",
      "Reduced API cost 25% by spearheading AI migration from OpenAI to Google Gemini with prompt engineering and A/B testing.",
      "Boosted performance 30% via state-management refactoring, lazy loading, and code splitting — improving Lighthouse & Core Web Vitals.",
    ],
    tech: ["React.js", "Node.js", "TypeScript", "PostgreSQL", "JWT", "Google Gemini", "OpenAI", "REST APIs", "SQL"],
  },
  {
    company: "Desk365",
    role: "Software Engineer",
    period: "Nov 2023 — Dec 2024",
    location: "San Jose, CA",
    type: "FULL-TIME",
    glyph: "structure",
    summary:
      "Led front-end migration, engineered payment systems, and built automated workflows for a B2B SaaS help-desk platform.",
    metrics: [
      { value: "10K+", label: "Daily Active Users" },
      { value: "40%", label: "Workload Reduction" },
      { value: "90%+", label: "Test Coverage" },
      { value: "CI/CD", label: "Automated Pipelines" },
    ],
    bullets: [
      "Drove an end-to-end Angular 14→17 migration benefiting 10,000+ daily active users, improving rendering and UX.",
      "Reduced manual support workload 40% via an Automated Ticket Assignment module with intelligent routing.",
      "Achieved 90%+ coverage on a secure Stripe payment module with Jest — zero-defect transactions in production.",
      "Architected modular React/TypeScript component libraries with documented APIs, enforcing cross-team reuse.",
      "Containerized microservices with Docker and built GitHub Actions pipelines, cutting release-cycle time.",
    ],
    tech: ["Angular 14–17", "React", "TypeScript", "Node.js", "Stripe", "Docker", "GitHub Actions", "Jest"],
  },
];

// ---------------------------------------------------------------------------
//  PROJECT UNIVERSE (Section 4)
// ---------------------------------------------------------------------------
export type ProjectWorld =
  | "commerce-city"
  | "finance-network"
  | "glass-os"
  | "data-river"
  | "knowledge-graph"
  | "presence-mesh";

export interface Project {
  id: string;
  title: string;
  tagline: string;
  world: ProjectWorld;
  accent: string; // hex
  short: string;
  details: string[];
  tech: string[];
  github: string;
  live?: string;
  suggested?: boolean; // flagged for user review
}

export const PROJECTS: Project[] = [
  {
    id: "stack-store",
    title: "Stack Store",
    tagline: "Full-stack commerce, engineered to scale",
    world: "commerce-city",
    accent: "#ffb347",
    short:
      "A responsive, mobile-first full-stack e-commerce platform with real-time cart and order processing.",
    details: [
      "Mobile-first React app with reusable component architecture and React Hooks state management.",
      "Real-time REST API integration for cart and order processing.",
      "Redis caching layer optimizing concurrent API requests — 30% faster average response under load.",
      "Stateless JWT auth with role-based access wrapping the environment.",
    ],
    tech: ["React", "Node.js", "Redis", "REST APIs", "JWT", "React Hooks"],
    github: "https://github.com/AswathKrishna",
  },
  {
    id: "splitify",
    title: "Splitify",
    tagline: "Distributed expense intelligence",
    world: "finance-network",
    accent: "#7fd1ff",
    short:
      "A full-stack Splitwise-style expense tracker with group management and automated balance settlement.",
    details: [
      "Group management with automated balance calculations across a multi-user financial graph.",
      "Normalized PostgreSQL schema for accurate financial data and REST APIs.",
      "Transaction handling with PostgreSQL concurrency control — ACID compliance during simultaneous balance updates.",
      "Net-settlement aggregation collapses many transactions into minimal transfers.",
    ],
    tech: ["Python", "PostgreSQL", "REST APIs", "ACID", "Concurrency"],
    github: "https://github.com/AswathKrishna",
  },
  {
    id: "ios-task-manager",
    title: "iOS Task Manager",
    tagline: "Native, offline-first, Apple-grade",
    world: "glass-os",
    accent: "#d8dee9",
    short:
      "A native iOS task manager built with Swift, UIKit, and Core Data — offline-first with REST sync.",
    details: [
      "Offline-first architecture backed by Core Data with background REST synchronization.",
      "Fluid native UI animations following Apple Human Interface Guidelines.",
      "Conflict-aware sync layer keeps local and remote state consistent.",
      "Clean MVVM Swift architecture for testability and maintainability.",
    ],
    tech: ["Swift", "UIKit", "Core Data", "REST APIs", "iOS"],
    github: "https://github.com/AswathKrishna",
  },
  {
    id: "data-pipeline",
    title: "Distributed Analytics Pipeline",
    tagline: "Big data, processed at the speed of streams",
    world: "data-river",
    accent: "#ffd27f",
    short:
      "A big-data analytics pipeline processing high-volume event streams with Spark, Hadoop, and Hive.",
    suggested: true,
    details: [
      "Ingests high-volume event streams and processes them through Spark batch + streaming jobs.",
      "HDFS storage layer with Hive for SQL-style analytical queries over petabyte-scale data.",
      "Partitioning and bucketing strategies tuned for query performance.",
      "Built from coursework in Advanced Data Management (MapReduce, Hadoop, Spark, Hive).",
    ],
    tech: ["Apache Spark", "Hadoop", "Hive", "Kafka", "Python", "SQL"],
    github: "https://github.com/AswathKrishna",
  },
  {
    id: "rag-assistant",
    title: "AI RAG Knowledge Assistant",
    tagline: "Answers, grounded in your knowledge",
    world: "knowledge-graph",
    accent: "#ffab5e",
    short:
      "A retrieval-augmented LLM assistant that answers questions grounded in a private document corpus.",
    suggested: true,
    details: [
      "Document ingestion → chunking → embedding pipeline into a vector store.",
      "Semantic retrieval feeds context to Gemini/OpenAI for grounded, cited answers.",
      "Streaming responses with source attribution to reduce hallucination.",
      "Extends production AI-integration work from the Driveyo platform.",
    ],
    tech: ["Python", "OpenAI", "Google Gemini", "Vector DB", "FastAPI", "React"],
    github: "https://github.com/AswathKrishna",
  },
  {
    id: "collab-platform",
    title: "Real-time Collab Platform",
    tagline: "Multiplayer, in perfect sync",
    world: "presence-mesh",
    accent: "#9be7ff",
    short:
      "A real-time collaborative workspace with live presence and conflict-free synchronized editing.",
    suggested: true,
    details: [
      "WebSocket transport with live cursor presence across connected clients.",
      "CRDT-based synchronization for conflict-free concurrent editing.",
      "Redis pub/sub fan-out for horizontal scalability.",
      "Optimistic UI with reconciliation for instant feedback.",
    ],
    tech: ["TypeScript", "WebSockets", "CRDT", "Redis", "Node.js", "React"],
    github: "https://github.com/AswathKrishna",
  },
];

// ---------------------------------------------------------------------------
//  TECH STACK — NEURAL WEB (Section 5)
// ---------------------------------------------------------------------------
export type SkillGroup =
  | "Languages"
  | "Frontend"
  | "Backend"
  | "Data"
  | "DevOps"
  | "AI";

export interface Skill {
  name: string;
  group: SkillGroup;
}

export const SKILLS: Skill[] = [
  { name: "JavaScript", group: "Languages" },
  { name: "TypeScript", group: "Languages" },
  { name: "Python", group: "Languages" },
  { name: "Java", group: "Languages" },
  { name: "Swift", group: "Languages" },
  { name: "C++", group: "Languages" },
  { name: "Go", group: "Languages" },

  { name: "React", group: "Frontend" },
  { name: "Angular", group: "Frontend" },
  { name: "Next.js", group: "Frontend" },
  { name: "Tailwind", group: "Frontend" },

  { name: "Node.js", group: "Backend" },
  { name: "Express", group: "Backend" },
  { name: "GraphQL", group: "Backend" },
  { name: "REST APIs", group: "Backend" },

  { name: "PostgreSQL", group: "Data" },
  { name: "MongoDB", group: "Data" },
  { name: "Redis", group: "Data" },
  { name: "Spark", group: "Data" },
  { name: "Hadoop", group: "Data" },

  { name: "Docker", group: "DevOps" },
  { name: "GitHub Actions", group: "DevOps" },

  { name: "OpenAI", group: "AI" },
  { name: "Gemini", group: "AI" },
];

export const SKILL_GROUPS: { id: SkillGroup; color: string }[] = [
  { id: "Languages", color: "#ffb347" },
  { id: "Frontend", color: "#7fd1ff" },
  { id: "Backend", color: "#ffd27f" },
  { id: "Data", color: "#9be7ff" },
  { id: "DevOps", color: "#ffab5e" },
  { id: "AI", color: "#ffe0a3" },
];

// ---------------------------------------------------------------------------
//  EDUCATION ARCHIVE (Section 6)
// ---------------------------------------------------------------------------
export interface EducationEntry {
  degree: string;
  field: string;
  school: string;
  abbr: string;
  period: string;
  gpa: string;
  status: string;
  primary: boolean;
  courses: string[];
  highlights: string[];
}

export const EDUCATION: EducationEntry[] = [
  {
    degree: "Master of Science",
    field: "Computer Science",
    school: "California State University, Long Beach",
    abbr: "CSULB",
    period: "Jan 2025 — Dec 2026",
    gpa: "3.4 / 4.0",
    status: "IN PROGRESS",
    primary: true,
    courses: [
      "Analysis of Algorithms",
      "Software Engineering",
      "Computer Architecture",
      "Advanced Data Management",
      "Machine Learning",
      "Deep Learning for Healthcare",
      "Spark",
      "Hadoop",
    ],
    highlights: [
      "Focused on AI/ML systems and distributed computing.",
      "Researching deep-learning applications in healthcare.",
      "Coursework bridging theory and industry practice.",
    ],
  },
  {
    degree: "Bachelor of Engineering",
    field: "Computer Science",
    school: "Kumaraguru College of Technology",
    abbr: "KCT",
    period: "2020 — 2024",
    gpa: "9.02 / 10",
    status: "COMPLETED",
    primary: false,
    courses: [
      "Data Structures & Algorithms",
      "Operating Systems",
      "Database Management",
      "Computer Networks",
      "Artificial Intelligence",
    ],
    highlights: [
      "Graduated with distinction — 9.02/10 (top percentile).",
      "Strong foundation in CS fundamentals.",
    ],
  },
];

// ---------------------------------------------------------------------------
//  SECTION MAP — drives camera rig & scroll
// ---------------------------------------------------------------------------
export const SECTIONS = [
  { id: "identity", label: "IDENTITY CORE", index: 0 },
  { id: "profile", label: "SYSTEM PROFILE", index: 1 },
  { id: "journey", label: "ENGINEERING JOURNEY", index: 2 },
  { id: "projects", label: "PROJECT UNIVERSE", index: 3 },
  { id: "skills", label: "TECH MATRIX", index: 4 },
  { id: "education", label: "KNOWLEDGE ARCHIVE", index: 5 },
  { id: "contact", label: "MISSION CONTROL", index: 6 },
] as const;

export const SECTION_COUNT = SECTIONS.length;
