import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aswath Krishna — Software Engineer & AI Systems Builder",
  description:
    "An immersive 3D experience by Aswath Krishna — full-stack software engineer and MS Computer Science candidate specializing in scalable systems, AI-powered applications, and distributed computing.",
  keywords: [
    "Aswath Krishna",
    "Software Engineer",
    "Full Stack Developer",
    "AI Systems",
    "Distributed Systems",
    "React",
    "Node.js",
    "TypeScript",
    "Next.js",
    "Three.js",
    "CSULB",
  ],
  authors: [{ name: "Aswath Krishna" }],
  creator: "Aswath Krishna",
  metadataBase: new URL("https://aswathkrishna.dev"),
  openGraph: {
    type: "website",
    title: "Aswath Krishna — Software Engineer & AI Systems Builder",
    description:
      "A cinematic 3D operating system telling the story of a full-stack software engineer and AI systems builder.",
    siteName: "AK OS",
    images: [{ url: "/og.svg", width: 1200, height: 630, alt: "Aswath Krishna — AK OS Portfolio" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Aswath Krishna — Software Engineer & AI Systems Builder",
    description: "Immersive 3D portfolio · React · Node.js · TypeScript · AI · Distributed Systems",
    images: ["/og.svg"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#05060a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-void text-ink-white antialiased">{children}</body>
    </html>
  );
}
