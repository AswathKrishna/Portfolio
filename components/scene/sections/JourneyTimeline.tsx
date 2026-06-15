"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";
import SectionGroup from "../parts/SectionGroup";
import { HEX } from "@/lib/theme";

// ---- glowing amber path with travelling data packets -----------------------
function EnergyPath() {
  const packets = useRef<THREE.Points>(null);
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.5, 16),
        new THREE.Vector3(-3, 0.4, 8),
        new THREE.Vector3(2.4, -0.2, -2),
        new THREE.Vector3(-2, 0.6, -10),
        new THREE.Vector3(0, -0.4, -18),
      ]),
    []
  );
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 120, 0.03, 8, false), [curve]);

  const packetData = useMemo(() => {
    const n = 26;
    const pos = new Float32Array(n * 3);
    const offs = Array.from({ length: n }, () => Math.random());
    return { n, pos, offs };
  }, []);

  useFrame((state) => {
    if (!packets.current) return;
    const t = state.clock.elapsedTime * 0.06;
    const arr = packets.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < packetData.n; i++) {
      const u = (packetData.offs[i] + t) % 1;
      const p = curve.getPointAt(u);
      arr[i * 3] = p.x;
      arr[i * 3 + 1] = p.y;
      arr[i * 3 + 2] = p.z;
    }
    packets.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <group>
      <mesh geometry={tube}>
        <meshBasicMaterial color={HEX.amber} transparent opacity={0.5} />
      </mesh>
      <points ref={packets}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[packetData.pos, 3]} />
        </bufferGeometry>
        <pointsMaterial color={HEX.amberBright} size={0.16} transparent sizeAttenuation />
      </points>
    </group>
  );
}

// ---- Driveyo: AI sphere + neural net ---------------------------------------
function DriveyoMonument() {
  const g = useRef<THREE.Group>(null);
  const { nodes, lines } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 22; i++) {
      const v = new THREE.Vector3()
        .randomDirection()
        .multiplyScalar(1.4 + Math.random() * 0.5);
      pts.push(v);
    }
    const seg: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (pts[i].distanceTo(pts[j]) < 1.5) {
          seg.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
        }
      }
    }
    return { nodes: pts, lines: new Float32Array(seg) };
  }, []);

  useFrame((_, delta) => {
    if (g.current) g.current.rotation.y += delta * 0.25;
  });

  return (
    <group position={[-3.4, 0.5, 8]}>
      <Float speed={1.4} floatIntensity={0.5} rotationIntensity={0.2}>
        <group ref={g}>
          <mesh>
            <icosahedronGeometry args={[1.5, 1]} />
            <meshStandardMaterial
              color="#0a0d16"
              metalness={0.9}
              roughness={0.25}
              emissive={HEX.amberDeep}
              emissiveIntensity={0.25}
              wireframe
            />
          </mesh>
          {nodes.map((p, i) => (
            <mesh key={i} position={p}>
              <sphereGeometry args={[0.05, 8, 8]} />
              <meshBasicMaterial color={HEX.amberBright} />
            </mesh>
          ))}
          <lineSegments>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[lines, 3]} />
            </bufferGeometry>
            <lineBasicMaterial color={HEX.amber} transparent opacity={0.3} />
          </lineSegments>
        </group>
      </Float>
      <pointLight color={HEX.amber} intensity={4} distance={9} decay={2} />
    </group>
  );
}

// ---- Desk365: modular / containerized structures ---------------------------
function Desk365Monument() {
  const g = useRef<THREE.Group>(null);
  const blocks = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => ({
        pos: [
          ((i % 3) - 1) * 0.9,
          Math.floor(i / 3) * 0.9 - 0.9,
          ((i * 7) % 3 - 1) * 0.4,
        ] as [number, number, number],
        s: 0.6 + ((i % 3) * 0.12),
      })),
    []
  );
  useFrame((_, delta) => {
    if (g.current) g.current.rotation.y -= delta * 0.18;
  });
  return (
    <group position={[3, -0.3, -9]}>
      <Float speed={1.2} floatIntensity={0.5} rotationIntensity={0.15}>
        <group ref={g}>
          {blocks.map((b, i) => (
            <mesh key={i} position={b.pos}>
              <boxGeometry args={[b.s, b.s, b.s]} />
              <meshStandardMaterial
                color="#080b12"
                metalness={0.92}
                roughness={0.28}
                emissive={HEX.ice}
                emissiveIntensity={i % 2 ? 0.18 : 0.05}
              />
            </mesh>
          ))}
        </group>
      </Float>
      <pointLight color={HEX.ice} intensity={3} distance={9} decay={2} />
    </group>
  );
}

export default function JourneyTimeline() {
  return (
    <SectionGroup index={2} range={1.7}>
      <EnergyPath />
      <DriveyoMonument />
      <Desk365Monument />
      <ambientLight intensity={0.12} />
    </SectionGroup>
  );
}
