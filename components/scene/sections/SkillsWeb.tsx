"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import SectionGroup from "../parts/SectionGroup";
import { SKILLS, SKILL_GROUPS } from "@/lib/data";
import { useApp } from "@/lib/store";

interface Node {
  pos: THREE.Vector3;
  color: THREE.Color;
  group: string;
}
interface Edge {
  a: number;
  b: number;
}
interface Signal {
  edge: number;
  t: number;
}

function build() {
  const groupDir: Record<string, THREE.Vector3> = {};
  SKILL_GROUPS.forEach((g, i) => {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / SKILL_GROUPS.length);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    groupDir[g.id] = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.sin(phi) * Math.sin(theta),
      Math.cos(phi)
    ).multiplyScalar(4.4);
  });

  const colorOf: Record<string, string> = {};
  SKILL_GROUPS.forEach((g) => (colorOf[g.id] = g.color));

  const nodes: Node[] = SKILLS.map((s) => {
    const base = groupDir[s.group].clone();
    const jitter = new THREE.Vector3(
      (Math.random() - 0.5) * 3.2,
      (Math.random() - 0.5) * 3.2,
      (Math.random() - 0.5) * 3.2
    );
    return {
      pos: base.add(jitter),
      color: new THREE.Color(colorOf[s.group]),
      group: s.group,
    };
  });

  const edges: Edge[] = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const d = nodes[i].pos.distanceTo(nodes[j].pos);
      const sameGroup = nodes[i].group === nodes[j].group;
      if ((sameGroup && d < 4) || d < 2.4) edges.push({ a: i, b: j });
    }
  }
  return { nodes, edges };
}

export default function SkillsWeb({ quality }: { quality: "high" | "mid" | "low" }) {
  const setCursorHover = useApp((s) => s.setCursorHover);
  const { nodes, edges } = useMemo(() => build(), []);
  const group = useRef<THREE.Group>(null);
  const signalsRef = useRef<Signal[]>([]);
  const signalPts = useRef<THREE.Points>(null);
  const [active, setActive] = useState<number | null>(null);

  // drag-to-rotate
  const drag = useRef({ on: false, x: 0, y: 0, vx: 0, vy: 0, rx: 0, ry: 0 });
  const gyro = useRef({ x: 0, y: 0 });

  const lineGeo = useMemo(() => {
    const arr = new Float32Array(edges.length * 6);
    edges.forEach((e, i) => {
      const a = nodes[e.a].pos;
      const b = nodes[e.b].pos;
      arr.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, [edges, nodes]);

  const signalGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(60 * 3), 3));
    return g;
  }, []);

  // gyroscope tilt on mobile
  useEffect(() => {
    if (quality !== "low") return;
    const onOrient = (e: DeviceOrientationEvent) => {
      gyro.current.x = ((e.gamma ?? 0) / 45) * 0.4;
      gyro.current.y = ((e.beta ?? 0) / 90) * 0.4;
    };
    window.addEventListener("deviceorientation", onOrient);
    return () => window.removeEventListener("deviceorientation", onOrient);
  }, [quality]);

  const fireSignals = (node: number) => {
    edges.forEach((e, i) => {
      if (e.a === node || e.b === node) signalsRef.current.push({ edge: i, t: 0 });
    });
  };

  useFrame((_, delta) => {
    if (!group.current) return;

    // rotation: auto + drag momentum + gyro
    if (!drag.current.on) {
      drag.current.vx *= 0.94;
      drag.current.vy *= 0.94;
      drag.current.ry += 0.0016; // gentle auto-spin
    }
    drag.current.rx += drag.current.vy;
    drag.current.ry += drag.current.vx;
    group.current.rotation.y += (drag.current.ry + gyro.current.x - group.current.rotation.y) * 0.1;
    group.current.rotation.x += (drag.current.rx + gyro.current.y - group.current.rotation.x) * 0.1;

    // advance signals
    const sig = signalsRef.current;
    for (let i = sig.length - 1; i >= 0; i--) {
      sig[i].t += delta * 1.6;
      if (sig[i].t > 1) sig.splice(i, 1);
    }
    if (signalPts.current) {
      const arr = signalPts.current.geometry.attributes.position.array as Float32Array;
      const count = Math.min(sig.length, 60);
      for (let i = 0; i < count; i++) {
        const e = edges[sig[i].edge];
        const a = nodes[e.a].pos;
        const b = nodes[e.b].pos;
        const t = sig[i].t;
        arr[i * 3] = a.x + (b.x - a.x) * t;
        arr[i * 3 + 1] = a.y + (b.y - a.y) * t;
        arr[i * 3 + 2] = a.z + (b.z - a.z) * t;
      }
      for (let i = count; i < 60; i++) {
        arr[i * 3] = arr[i * 3 + 1] = arr[i * 3 + 2] = 9999;
      }
      signalPts.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    drag.current.on = true;
    drag.current.x = e.clientX;
    drag.current.y = e.clientY;
  };
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!drag.current.on) return;
    drag.current.vx = (e.clientX - drag.current.x) * 0.0006;
    drag.current.vy = (e.clientY - drag.current.y) * 0.0006;
    drag.current.x = e.clientX;
    drag.current.y = e.clientY;
  };
  const onUp = () => (drag.current.on = false);

  return (
    <SectionGroup index={4} range={1.7}>
      {/* drag plane */}
      <mesh
        visible={false}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={onUp}
      >
        <sphereGeometry args={[9, 8, 8]} />
        <meshBasicMaterial side={THREE.BackSide} />
      </mesh>

      <group ref={group}>
        <lineSegments geometry={lineGeo}>
          <lineBasicMaterial color={0xffb347} transparent opacity={0.16} />
        </lineSegments>

        {nodes.map((n, i) => (
          <mesh
            key={i}
            position={n.pos}
            scale={active === i ? 1.8 : 1}
            onPointerOver={(e) => {
              e.stopPropagation();
              setActive(i);
              setCursorHover(true);
              fireSignals(i);
            }}
            onPointerOut={() => {
              setActive(null);
              setCursorHover(false);
            }}
          >
            <sphereGeometry args={[0.13, 12, 12]} />
            <meshBasicMaterial color={n.color} />
          </mesh>
        ))}

        <points ref={signalPts} geometry={signalGeo}>
          <pointsMaterial color={0xffe0a3} size={0.2} transparent sizeAttenuation />
        </points>
      </group>
      <ambientLight intensity={0.2} />
    </SectionGroup>
  );
}
