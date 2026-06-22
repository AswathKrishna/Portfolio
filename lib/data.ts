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
    { label: "Experience", value: "3+ Years" },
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
//  ENGINEERING JOURNEY (Section 2)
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
    company: "Desk365",
    role: "Software Engineer Intern",
    period: "Jun 2026 — Present",
    location: "San Jose, CA",
    type: "CURRENT",
    glyph: "sphere",
    summary:
      "Returning to Desk365 while pursuing MS CS at CSULB — building new product features, improving platform reliability, and shipping full-stack work for a B2B help-desk SaaS serving 10,000+ daily users.",
    metrics: [
      { value: "10K+", label: "Daily Users" },
      { value: "B2B", label: "SaaS Platform" },
      { value: "Jun '26", label: "Start" },
    ],
    bullets: [
      "Developing and shipping new product features for the Desk365 help-desk platform, focusing on React front-end and Node.js API work.",
      "Collaborating with senior engineers to improve feature delivery, code quality, and CI/CD practices.",
      "Leveraging prior full-time engineering experience to onboard fast and contribute from day one.",
      "Building reusable React and TypeScript UI components and wiring them to Node.js REST endpoints for new help-desk workflows.",
      "Improving platform reliability by triaging production issues and tightening error handling across the API layer.",
      "Writing and reviewing pull requests with senior engineers, expanding test coverage to catch regressions before release.",
    ],
    tech: ["React", "TypeScript", "Node.js", "REST APIs"],
  },
  {
    company: "Driveyo",
    role: "Software Engineer Intern",
    period: "Jan 2026 — Jun 2026",
    location: "Los Angeles, CA",
    type: "INTERNSHIP",
    glyph: "sphere",
    summary:
      "Built scalable full-stack applications and led AI API integration for an automotive-tech platform.",
    metrics: [
      { value: "35%", label: "UI Responsiveness" },
      { value: "40%", label: "Latency Reduction" },
      { value: "25%", label: "API Cost Reduction" },
    ],
    bullets: [
      "Improved UI responsiveness 35% via React component optimization and performance profiling.",
      "Cut data-retrieval latency 40% through SQL query optimization, indexing, and schema design.",
      "Reduced API cost 25% by migrating from OpenAI to Google Gemini with prompt engineering and A/B testing.",
      "Maintained 99.9% uptime supporting 10,000+ user records with JWT auth, RBAC, and CRUD.",
      "Boosted performance 30% via state-management refactoring, lazy loading, and code splitting.",
      "Worked end-to-end across the stack — React UI, Node.js services, and PostgreSQL — to ship automotive-tech features from design to deploy.",
    ],
    tech: ["React.js", "Node.js", "TypeScript", "PostgreSQL", "Google Gemini", "REST APIs", "SQL"],
  },
  {
    company: "Desk365",
    role: "Software Engineer",
    period: "Nov 2022 — Dec 2024",
    location: "San Jose, CA · Remote",
    type: "FULL-TIME",
    glyph: "structure",
    summary:
      "Led front-end migration, engineered payment systems, and built automated workflows for a B2B SaaS help-desk platform.",
    metrics: [
      { value: "10K+", label: "Daily Active Users" },
      { value: "40%", label: "Workload Reduction" },
      { value: "90%+", label: "Test Coverage" },
    ],
    bullets: [
      "Drove Angular 14→17 migration benefiting 10,000+ daily active users, improving rendering and UX.",
      "Reduced manual support workload 40% via an Automated Ticket Assignment module with intelligent routing.",
      "Achieved 90%+ coverage on a secure Stripe payment module with Jest — zero-defect transactions in production.",
      "Architected modular React/TypeScript component libraries with documented APIs, enforcing cross-team reuse.",
      "Containerized microservices with Docker and built GitHub Actions pipelines, cutting release-cycle time.",
      "Partnered with product and QA to deliver customer-facing help-desk features on a steady release cadence.",
    ],
    tech: ["Angular 14–17", "React", "TypeScript", "Node.js", "Stripe", "Docker", "GitHub Actions", "Jest"],
  },
];

// ---------------------------------------------------------------------------
//  PROJECT UNIVERSE (Section 3)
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
    title: "Ecommerce Store",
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
    live: "https://leather-jacket-ecommerce.vercel.app/",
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
//  TECH STACK — NEURAL WEB (Section 4)
// ---------------------------------------------------------------------------
export type SkillGroup =
  | "Languages"
  | "Frontend"
  | "Backend"
  | "Data"
  | "ML"
  | "DevOps"
  | "AI";

export interface Skill {
  name: string;
  group: SkillGroup;
  icon: string; // key into TECH_ICONS (lib/techIcons.ts)
  description: string; // short blurb shown on the keyboard panel
}

export const SKILLS: Skill[] = [
  {
    name: "JavaScript",
    group: "Languages",
    icon: "javascript",
    description:
      "The language I started with — it drives every interactive front-end and Node service I ship.",
  },
  {
    name: "TypeScript",
    group: "Languages",
    icon: "typescript",
    description:
      "My default for both front-end and backend — type-safe components, APIs, and shared models.",
  },
  {
    name: "Python",
    group: "Languages",
    icon: "python",
    description:
      "Backend services, data pipelines, and AI tooling — from Splitify to RAG knowledge assistants.",
  },
  {
    name: "Java",
    group: "Languages",
    icon: "java",
    description:
      "Object-oriented fundamentals and JVM services — a core part of my CS foundation.",
  },
  {
    name: "C++",
    group: "Languages",
    icon: "cpp",
    description:
      "Systems-level programming and performance-critical algorithms from my engineering studies.",
  },
  {
    name: "React",
    group: "Frontend",
    icon: "react",
    description:
      "My primary UI library — I build reusable component libraries and cut render time across every role.",
  },
  {
    name: "Angular",
    group: "Frontend",
    icon: "angular",
    description:
      "Led an Angular 14→17 migration at Desk365 serving 10,000+ daily active users.",
  },
  {
    name: "Next.js",
    group: "Frontend",
    icon: "nextjs",
    description:
      "Full-stack React framework — server rendering, routing, and this very portfolio.",
  },
  {
    name: "Tailwind",
    group: "Frontend",
    icon: "tailwind",
    description:
      "Utility-first styling for fast, consistent, fully responsive interfaces.",
  },

  {
    name: "Node.js",
    group: "Backend",
    icon: "nodejs",
    description:
      "My go-to runtime for the REST APIs and services that power full-stack products.",
  },
  {
    name: "Express",
    group: "Backend",
    icon: "express",
    description:
      "Lightweight Node framework for clean, well-structured REST endpoints.",
  },
  {
    name: "GraphQL",
    group: "Backend",
    icon: "graphql",
    description:
      "Typed, flexible APIs that let clients fetch exactly the data they need.",
  },
  {
    name: "REST APIs",
    group: "Backend",
    icon: "rest",
    description:
      "Designed and consumed REST endpoints with JWT auth and RBAC across every project.",
  },

  {
    name: "PostgreSQL",
    group: "Data",
    icon: "postgresql",
    description:
      "Relational schema design, indexing, and ACID transactions — cut query latency 40%.",
  },
  {
    name: "MongoDB",
    group: "Data",
    icon: "mongodb",
    description:
      "Document storage for flexible, fast-evolving data models.",
  },
  {
    name: "Redis",
    group: "Data",
    icon: "redis",
    description:
      "In-memory caching and pub/sub — sped up API responses ~30% under load.",
  },
  {
    name: "Spark",
    group: "Data",
    icon: "spark",
    description:
      "Distributed batch and stream processing for big-data analytics pipelines.",
  },
  {
    name: "Hadoop",
    group: "Data",
    icon: "hadoop",
    description:
      "HDFS and MapReduce for petabyte-scale storage and analytical queries.",
  },

  {
    name: "Docker",
    group: "DevOps",
    icon: "docker",
    description:
      "Containerized microservices for reproducible builds and clean deployments.",
  },
  {
    name: "GitHub Actions",
    group: "DevOps",
    icon: "ghactions",
    description:
      "CI/CD pipelines that automate testing and shrink the release cycle.",
  },

  {
    name: "Kubernetes",
    group: "DevOps",
    icon: "kubernetes",
    description:
      "Container orchestration — scaling services and serving ML models in production.",
  },
  {
    name: "PyTorch",
    group: "ML",
    icon: "pytorch",
    description:
      "My default deep-learning framework — building, training, and fine-tuning neural networks.",
  },
  {
    name: "TensorFlow",
    group: "ML",
    icon: "tensorflow",
    description:
      "End-to-end ML platform for training and deploying production deep-learning models.",
  },
  {
    name: "scikit-learn",
    group: "ML",
    icon: "scikitlearn",
    description:
      "Classical ML — regression, classification, and clustering with clean, reliable pipelines.",
  },
  {
    name: "Pandas",
    group: "ML",
    icon: "pandas",
    description:
      "Data wrangling and analysis — the backbone of every ML feature pipeline I build.",
  },
  {
    name: "NumPy",
    group: "ML",
    icon: "numpy",
    description:
      "Vectorised numerical computing — the math foundation under every ML workflow.",
  },
  {
    name: "Keras",
    group: "ML",
    icon: "keras",
    description:
      "High-level neural-network API for fast deep-learning prototyping on TensorFlow.",
  },
  {
    name: "Hugging Face",
    group: "ML",
    icon: "huggingface",
    description:
      "Transformers and pretrained models — fine-tuning and deploying NLP/LLM pipelines.",
  },
  {
    name: "AWS",
    group: "DevOps",
    icon: "aws",
    description:
      "Cloud infrastructure — EC2, S3, Lambda, and managed services for scalable deployments.",
  },
  {
    name: "Git",
    group: "DevOps",
    icon: "git",
    description:
      "Version control — branching, code review, and collaborative workflows on every project.",
  },
  {
    name: "Codex",
    group: "AI",
    icon: "codex",
    description:
      "OpenAI's code model — AI pair-programming and automated code generation in my workflow.",
  },
  {
    name: "Claude Code",
    group: "AI",
    icon: "claude",
    description:
      "Anthropic's agentic coding tool — I build, refactor, and ship features faster with Claude in the loop.",
  },
];

export const SKILL_GROUPS: { id: SkillGroup; color: string }[] = [
  { id: "Languages", color: "#ffb347" },
  { id: "Frontend", color: "#7fd1ff" },
  { id: "Backend", color: "#ffd27f" },
  { id: "Data", color: "#9be7ff" },
  { id: "ML", color: "#c4a3ff" },
  { id: "DevOps", color: "#ffab5e" },
  { id: "AI", color: "#ffe0a3" },
];

// ---------------------------------------------------------------------------
//  EDUCATION ARCHIVE (Section 5)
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
  { id: "journey", label: "ENGINEERING JOURNEY", index: 1 },
  { id: "projects", label: "PROJECT UNIVERSE", index: 2 },
  { id: "skills", label: "TECH MATRIX", index: 3 },
  { id: "contact", label: "MISSION CONTROL", index: 4 },
] as const;

export const SECTION_COUNT = SECTIONS.length;
