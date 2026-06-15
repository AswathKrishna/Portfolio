"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";
import SectionGroup from "../parts/SectionGroup";
import { PROJECTS, Project } from "@/lib/data";
import { useApp } from "@/lib/store";

// ---------------------------------------------------------------------------
//  Motifs — each project world has a distinct silhouette
// ---------------------------------------------------------------------------
function Buildings({ c }: { c: THREE.Color }) {
  const heights = [1.4, 2.2, 1.0, 1.8, 1.2];
  return (
    <group position={[0, -0.6, 0]}>
      {heights.map((h, i) => (
        <mesh key={i} position={[(i - 2) * 0.42, h / 2, ((i % 2) - 0.5) * 0.4]}>
          <boxGeometry args={[0.3, h, 0.3]} />
          <meshStandardMaterial color="#06080e" metalness={0.9} roughness={0.3} emissive={c} emissiveIntensity={0.25} />
        </mesh>
      ))}
    </group>
  );
}

function NetworkMotif({ c, flat = false }: { c: THREE.Color; flat?: boolean }) {
  const { pts, lines } = useMemo(() => {
    const p: THREE.Vector3[] = [];
    for (let i = 0; i < 12; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(0.9 + Math.random() * 0.5);
      if (flat) v.y *= 0.3;
      p.push(v);
    }
    const seg: number[] = [];
    for (let i = 0; i < p.length; i++)
      for (let j = i + 1; j < p.length; j++)
        if (p[i].distanceTo(p[j]) < 1.1) seg.push(p[i].x, p[i].y, p[i].z, p[j].x, p[j].y, p[j].z);
    return { pts: p, lines: new Float32Array(seg) };
  }, [flat]);
  return (
    <group>
      {pts.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshBasicMaterial color={c} />
        </mesh>
      ))}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[lines, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={c} transparent opacity={0.4} />
      </lineSegments>
    </group>
  );
}

function Panels({ c }: { c: THREE.Color }) {
  return (
    <group>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[i * 0.12 - 0.12, i * 0.18 - 0.18, i * 0.12]} rotation={[0, 0.2, 0]}>
          <boxGeometry args={[1.4, 0.9, 0.04]} />
          <meshPhysicalMaterial
            color="#0a0e16"
            metalness={0.4}
            roughness={0.1}
            transmission={0.6}
            thickness={0.5}
            emissive={c}
            emissiveIntensity={0.12}
            transparent
            opacity={0.85}
          />
        </mesh>
      ))}
    </group>
  );
}

function Stream({ c }: { c: THREE.Color }) {
  const pts = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const n = 120;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a[i * 3] = (Math.random() - 0.5) * 2.4;
      a[i * 3 + 1] = (Math.random() - 0.5) * 1.2;
      a[i * 3 + 2] = (Math.random() - 0.5) * 0.8;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    return g;
  }, []);
  useFrame((_, delta) => {
    if (!pts.current) return;
    const arr = pts.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i] += delta * 0.6;
      if (arr[i] > 1.2) arr[i] = -1.2;
    }
    pts.current.geometry.attributes.position.needsUpdate = true;
  });
  return (
    <points ref={pts} geometry={geo}>
      <pointsMaterial color={c} size={0.06} transparent opacity={0.8} sizeAttenuation />
    </points>
  );
}

function MeshGrid({ c }: { c: THREE.Color }) {
  return (
    <mesh rotation={[-Math.PI / 2.6, 0, 0]}>
      <planeGeometry args={[2, 2, 8, 8]} />
      <meshBasicMaterial color={c} wireframe transparent opacity={0.55} />
    </mesh>
  );
}

function Motif({ world, c }: { world: Project["world"]; c: THREE.Color }) {
  switch (world) {
    case "commerce-city":
      return <Buildings c={c} />;
    case "finance-network":
      return <NetworkMotif c={c} />;
    case "glass-os":
      return <Panels c={c} />;
    case "data-river":
      return <Stream c={c} />;
    case "knowledge-graph":
      return <NetworkMotif c={c} flat />;
    case "presence-mesh":
      return <MeshGrid c={c} />;
  }
}

// ---------------------------------------------------------------------------
//  A single clickable project world
// ---------------------------------------------------------------------------
function World({ project, position }: { project: Project; position: [number, number, number] }) {
  const setOpenProject = useApp((s) => s.setOpenProject);
  const setCursorHover = useApp((s) => s.setCursorHover);
  const [hover, setHover] = useState(false);
  const g = useRef<THREE.Group>(null);
  const shell = useRef<THREE.Mesh>(null);
  const color = useMemo(() => new THREE.Color(project.accent), [project.accent]);

  useFrame((_, delta) => {
    if (!g.current) return;
    const target = hover ? 1.18 : 1;
    g.current.scale.lerp(new THREE.Vector3(target, target, target), 0.12);
    if (shell.current) shell.current.rotation.y += delta * (hover ? 0.6 : 0.15);
  });

  return (
    <group position={position}>
      <Float speed={1.3} floatIntensity={0.7} rotationIntensity={0.2}>
        <group
          ref={g}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHover(true);
            setCursorHover(true);
          }}
          onPointerOut={() => {
            setHover(false);
            setCursorHover(false);
          }}
          onClick={(e) => {
            e.stopPropagation();
            setOpenProject(project.id);
          }}
        >
          {/* invisible hit sphere for easy clicking */}
          <mesh visible={false}>
            <sphereGeometry args={[1.8, 8, 8]} />
            <meshBasicMaterial />
          </mesh>

          <Motif world={project.world} c={color} />

          {/* orbiting wireframe shell */}
          <mesh ref={shell}>
            <icosahedronGeometry args={[1.9, 0]} />
            <meshBasicMaterial color={color} wireframe transparent opacity={hover ? 0.35 : 0.14} />
          </mesh>

          <pointLight color={color} intensity={hover ? 5 : 2} distance={7} decay={2} />
        </group>
      </Float>
    </group>
  );
}

const POSITIONS: [number, number, number][] = [
  [-6, 1.6, 5],
  [6, 1.2, 4],
  [-7, -1.6, -3],
  [7, -1.3, -3],
  [-3.6, 0.2, -10],
  [3.6, 0.5, -10],
];

export default function ProjectsField() {
  return (
    <SectionGroup index={3} range={1.8}>
      {PROJECTS.map((p, i) => (
        <World key={p.id} project={p} position={POSITIONS[i % POSITIONS.length]} />
      ))}
      <ambientLight intensity={0.1} />
    </SectionGroup>
  );
}
