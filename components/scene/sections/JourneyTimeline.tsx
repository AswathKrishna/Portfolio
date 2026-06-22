"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Float, useTexture, Html, Line } from "@react-three/drei";
import * as THREE from "three";
import SectionGroup from "../parts/SectionGroup";
import { useApp, scrollRef } from "@/lib/store";
import { sectionProgress, smoothstep } from "@/lib/layout";

// Labels (city pins + the "(spin me)" hint) are DOM overlays with no fog, so a
// hard mount would pop them in while the globe is still a distant, foggy speck
// mid-scroll. Instead fade them with the section's focus so they only read once
// the Earth is genuinely centred on screen — and fade back out as it leaves.
const LABEL_FADE_LO = 0.7; // focus where labels begin to appear
const LABEL_FADE_HI = 0.96; // focus where labels reach full opacity (Earth centred)
const labelOpacity = (scroll: number) =>
  smoothstep(LABEL_FADE_LO, LABEL_FADE_HI, sectionProgress(scroll, 1).focus);

// ---- Drag-to-rotate photoreal Earth ----------------------------------------
//  Matte Blue-Marble globe (the recipe that never flickered) + a subtle cloud
//  shell + a dim night-side city-lights glow + pinned markers for the two
//  California cities in the work history. Everything bright is kept BELOW the
//  scene's Bloom threshold so the globe never pulses.
//    • earth_day    — Blue-Marble albedo (the "ultrarealistic surface")
//    • earth_clouds — thin, semi-transparent cloud layer ("bits of clouds")
//    • earth_lights — city lights, lit only on the side facing away from the sun
//  • Spins on its own (gentle) — drag to take control; momentum on release.
const AUTO_SPIN = 0.2; // continuous globe rotation, rad/s (~31s per turn — gentle)
const DRAG_SENS = 0.006;
const PITCH_LIMIT = 1.2;
const RADIUS = 2.85;
// Yaw/pitch that frames coastal California (San Jose + LA pins) toward the
// camera. The section re-centres here whenever it scrolls out of view.
const FRAME_Y = -1.72;
const FRAME_X = 0.1;
const SUN_DIR = new THREE.Vector3(8, 3.5, 11).normalize();

// Equirectangular lat/lng → point on the sphere. LON_OFFSET aligns the texture's
// prime meridian with three.js' sphere UVs (tuned so the coast of California
// lands where San Jose / LA should sit).
const LON_OFFSET = 180;
function latLngToVec3(lat: number, lng: number, r: number) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + LON_OFFSET) * Math.PI) / 180;
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta)
  );
}

interface City {
  id: string;
  name: string;
  tag: string;
  lat: number;
  lng: number;
  color: string;
  // screen-space vertical nudge (px) so the two near-identical city positions
  // don't overlap — San Jose's label rides high, Los Angeles' rides low. Kept
  // in 2D so it never pushes the anchor behind the globe (which would wrongly
  // occlude the label).
  labelDY: number;
}
const CITIES: City[] = [
  { id: "sj", name: "San Jose", tag: "current", lat: 37.34, lng: -121.89, color: "#ffb347", labelDY: 0 },
];

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

// A pinned city: a glowing dot on the surface, a thin pole out to a floating
// label that hides when the city rotates behind the globe.
function CityMarker({ city, occludeRef }: { city: City; occludeRef: React.RefObject<THREE.Mesh | null> }) {
  const base = useMemo(() => latLngToVec3(city.lat, city.lng, RADIUS * 1.004), [city]);
  // leader-line endpoint sits straight out from the city, clearly clear of the
  // globe silhouette so occlusion only triggers when the city is truly behind.
  const tip = useMemo(() => latLngToVec3(city.lat, city.lng, RADIUS * 1.18), [city]);
  const isCurrent = city.tag === "current";

  // Fade the label with the section focus so it only reads once the Earth is
  // centred (not the instant the markers mount, while the globe is still afar).
  const labelRef = useRef<HTMLDivElement>(null);
  useFrame(() => {
    const el = labelRef.current;
    if (el) el.style.opacity = String(labelOpacity(scrollRef.current));
  });
  return (
    <group>
      {/* glowing point of light sitting on the city */}
      <mesh position={base} raycast={() => null}>
        <sphereGeometry args={[isCurrent ? 0.055 : 0.045, 16, 16]} />
        <meshBasicMaterial color={city.color} toneMapped={false} />
      </mesh>
      {/* thin leader line from the surface out to the floating label */}
      <Line
        points={[base, tip]}
        color={city.color}
        lineWidth={1}
        transparent
        opacity={0.55}
        toneMapped={false}
        raycast={() => null}
      />
      {/* floating label — occluded by the globe when the city faces away */}
      <Html
        position={tip}
        center
        distanceFactor={11}
        occlude={[occludeRef as React.RefObject<THREE.Object3D>]}
        zIndexRange={[30, 0]}
      >
        <div
          ref={labelRef}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "3px 9px",
            whiteSpace: "nowrap",
            borderRadius: 999,
            fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: "0.04em",
            color: "#f4f1ec",
            background: "rgba(8,10,16,0.66)",
            border: `1px solid ${city.color}66`,
            boxShadow: `0 0 14px ${city.color}40`,
            backdropFilter: "blur(3px)",
            pointerEvents: "none",
            opacity: 0,
            transform: `translateY(${city.labelDY}px)`,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: 999,
              background: city.color,
              boxShadow: `0 0 8px ${city.color}`,
              flex: "0 0 auto",
            }}
          />
          {city.name}
          {city.tag && (
            <span style={{ color: city.color, fontWeight: 700 }}>
              {isCurrent ? "(current)" : city.tag}
            </span>
          )}
        </div>
      </Html>
    </group>
  );
}

function Earth() {
  const spinner = useRef<THREE.Group>(null);
  const clouds = useRef<THREE.Group>(null);
  const surfaceRef = useRef<THREE.Mesh>(null);
  const { gl } = useThree();
  const setCursorHover = useApp((s) => s.setCursorHover);

  const [colorMap, cloudMap, nightMap] = useTexture([
    "/textures/earth_day.jpg",
    "/textures/earth_clouds.jpg",
    "/textures/earth_lights.png",
  ]);

  useEffect(() => {
    colorMap.colorSpace = THREE.SRGBColorSpace;
    nightMap.colorSpace = THREE.SRGBColorSpace;
    for (const t of [colorMap, cloudMap, nightMap]) {
      t.anisotropy = 4;
      t.needsUpdate = true;
    }
  }, [colorMap, cloudMap, nightMap]);

  // Matte surface (no specular to alias) + a DIM night-side city-lights glow.
  // Strength is kept low so even the brightest lights stay near/under the Bloom
  // threshold — they glow without re-introducing the flicker.
  const surfaceMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      map: colorMap,
      roughness: 0.95,
      metalness: 0,
      color: "#f4f1ec",
      envMapIntensity: 0.15,
    });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uSunDir = { value: SUN_DIR };
      shader.uniforms.uNightMap = { value: nightMap };
      shader.uniforms.uNightStrength = { value: 0.9 };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWorldNormalE;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvWorldNormalE = normalize(mat3(modelMatrix) * normal);"
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
           varying vec3 vWorldNormalE;
           uniform vec3 uSunDir;
           uniform sampler2D uNightMap;
           uniform float uNightStrength;`
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
           float _sun = dot(normalize(vWorldNormalE), normalize(uSunDir));
           float _night = smoothstep(0.05, -0.22, _sun);
           vec3 _city = texture2D(uNightMap, vMapUv).rgb;
           _city = pow(_city, vec3(1.6)) * vec3(1.0, 0.8, 0.5);
           totalEmissiveRadiance += _city * _night * uNightStrength;`
        );
    };
    m.customProgramCacheKey = () => "earth-surface-v2";
    return m;
  }, [colorMap, nightMap]);

  const cloudsMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        alphaMap: cloudMap,
        transparent: true,
        depthWrite: false,
        color: "#dfe5ec",
        roughness: 1,
        metalness: 0,
        opacity: 0.55,
      }),
    [cloudMap]
  );

  // --- interaction state ----------------------------------------------------
  const rotY = useRef(FRAME_Y); // framed on California
  const rotX = useRef(FRAME_X);
  const velY = useRef(AUTO_SPIN);
  const velX = useRef(0);
  const dragging = useRef(false);
  const hovering = useRef(false);
  const last = useRef({ x: 0, y: 0, t: 0 });

  // City flags only mount while the journey section is clearly on screen — keeps
  // them out of the identity (first) section, where the distant globe would
  // otherwise project tiny stray labels.
  const [showMarkers, setShowMarkers] = useState(false);
  const showRef = useRef(false);
  const hintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragging.current) return;
      const now = performance.now();
      const dt = Math.max((now - last.current.t) / 1000, 0.001);
      const dx = e.clientX - last.current.x;
      const dy = e.clientY - last.current.y;
      last.current = { x: e.clientX, y: e.clientY, t: now };
      rotY.current += dx * DRAG_SENS;
      rotX.current = clamp(rotX.current + dy * DRAG_SENS, -PITCH_LIMIT, PITCH_LIMIT);
      velY.current = (dx * DRAG_SENS) / dt;
      velX.current = (dy * DRAG_SENS) / dt;
      e.preventDefault();
    };
    const onUp = () => {
      if (!dragging.current) return;
      dragging.current = false;
      if (!hovering.current) setCursorHover(false);
    };
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [setCursorHover]);

  useFrame((_, delta) => {
    const g = spinner.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const { focus } = sectionProgress(scrollRef.current, 1);

    // mount the flags only once the journey section is clearly in view
    const show = focus > 0.6;
    if (show !== showRef.current) {
      showRef.current = show;
      setShowMarkers(show);
    }
    // fade the "(spin me)" hint in with the Earth (same curve as the city label)
    if (hintRef.current)
      hintRef.current.style.opacity = String(labelOpacity(scrollRef.current));

    if (!dragging.current) {
      if (focus < 0.03) {
        // out of view → re-frame on California so the section opens on the pins
        rotY.current = FRAME_Y;
        rotX.current = FRAME_X;
        velX.current = 0;
        velY.current = AUTO_SPIN;
      } else {
        // continuous spin; pitch eases back to level, flick momentum settles
        velX.current += (0 - velX.current) * (1 - Math.exp(-4 * dt));
        velY.current += (AUTO_SPIN - velY.current) * (1 - Math.exp(-2.2 * dt));
        rotY.current += velY.current * dt;
        rotX.current = clamp(rotX.current + velX.current * dt, -PITCH_LIMIT, PITCH_LIMIT);
      }
    }
    g.rotation.y = rotY.current;
    g.rotation.x = rotX.current;
    if (clouds.current) clouds.current.rotation.y += 0.02 * dt;
  });

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    dragging.current = true;
    last.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    velY.current = 0;
    velX.current = 0;
    setCursorHover(true);
    try {
      gl.domElement.setPointerCapture(e.pointerId);
    } catch {
      /* not all pointer types support capture */
    }
  };

  return (
    <Float speed={0.5} floatIntensity={0.25} rotationIntensity={0}>
      <group position={[6.8, 0.4, 4]}>
        <group ref={spinner} rotation={[FRAME_X, FRAME_Y, 0]}>
          {/* solid Earth surface (only this layer takes the drag pointer) */}
          <mesh
            ref={surfaceRef}
            material={surfaceMat}
            frustumCulled={false}
            onPointerDown={onPointerDown}
            onPointerOver={(e) => {
              e.stopPropagation();
              hovering.current = true;
              setCursorHover(true);
            }}
            onPointerOut={() => {
              hovering.current = false;
              if (!dragging.current) setCursorHover(false);
            }}
          >
            <sphereGeometry args={[RADIUS, 96, 96]} />
          </mesh>

          {/* drifting cloud shell, just above the surface */}
          <group ref={clouds}>
            <mesh material={cloudsMat} raycast={() => null} frustumCulled={false} renderOrder={1}>
              <sphereGeometry args={[RADIUS * 1.015, 64, 64]} />
            </mesh>
          </group>

          {/* pinned California cities (rotate with the globe) — only mounted
              while the journey section is on screen */}
          {showMarkers &&
            CITIES.map((c) => <CityMarker key={c.id} city={c} occludeRef={surfaceRef} />)}
        </group>

        {/* "(spin me)" affordance hint — sits in the gap below the globe (does
            NOT rotate with it). Mounted only while the section is on screen. */}
        {showMarkers && (
          <Html position={[0, -(RADIUS + 1.15), 0]} center distanceFactor={10} zIndexRange={[20, 0]}>
            <div ref={hintRef} className="scene-hint" style={{ opacity: 0 }}>
              (spin me)
            </div>
          </Html>
        )}

        {/* Soft "sun", front-right. Moderate so the day side stays under Bloom. */}
        <pointLight color="#fff6ec" intensity={12} distance={40} decay={2} position={[8, 3.5, 11]} />
        <pointLight color="#3a4660" intensity={0.6} distance={18} decay={2} position={[-7, -1, 3]} />
      </group>
    </Float>
  );
}

export default function JourneyTimeline() {
  return (
    <SectionGroup index={1} range={1.7}>
      <Earth />
      <ambientLight intensity={0.12} />
    </SectionGroup>
  );
}
