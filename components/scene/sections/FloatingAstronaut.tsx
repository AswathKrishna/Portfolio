"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree, ThreeEvent } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import { scrollRef, useApp } from "@/lib/store";
import { ANCHORS, sectionProgress, ASTRONAUT_HOME, smoothstep } from "@/lib/layout";
import { HEX } from "@/lib/theme";

// ---------------------------------------------------------------------------
//  FLOATING ASTRONAUT — projects section (index 2)
//  A detailed, rigged astronaut drifts on the LEFT of the section while the
//  project cards sit on the right. He plays his "floating" loop, idles on a
//  spring-driven orbit, and the cursor can grab and *throw* him: momentum
//  carries him before the spring eases him back into his float.
//
//  Model: "Animated Floating Astronaut in Space Suit Loop" by LasquetiSpice —
//  CC-BY 4.0 (https://sketchfab.com/3d-models/animated-floating-astronaut-in-
//  space-suit-loop-e2c4b146e58141e4b87917456a9970b1). Converted spec/gloss →
//  metal/rough and meshopt+WebP-compressed (46 MB → 3.7 MB) so it loads fast
//  and stays offline-safe at runtime.
// ---------------------------------------------------------------------------

const MODEL_URL = "/models/astronaut.glb";
const SECTION_INDEX = 2;
const RANGE = 1.8; // visible window — wide enough to appear during the 2→3 dive
const ANCHOR = new THREE.Vector3(...ANCHORS[SECTION_INDEX]);

// Idle "home" — derived from the shared world anchor so the camera's fly-through
// (lib/layout.ts) and the model stay perfectly in sync. Centre-left + close to
// the projects camera, with only a tiny drift so he holds his mark.
const BASE = new THREE.Vector3(...ASTRONAUT_HOME).sub(ANCHOR);
const MODEL_SCALE = 1.8; // prominent but a touch smaller — close to camera here
const MODEL_CENTER_Y = 1.18; // model pivots at the feet; lift to centre on origin
const BASE_YAW = 0.12; // mostly face the camera so the wave reads toward us

// Spring feel — critically damped (ζ≈1) so he settles like a person drifting in
// zero-g, NOT like a rubber band snapping back.
const STIFFNESS = 2.2;
const FRICTION = 3.0;
const MAX_THROW = 10; // gentler fling cap

// Frame-rate-independent easing rates (alpha = 1 − e^(−rate·dt))
const FOLLOW_RATE = 50;
const VEL_SMOOTH_RATE = 42;
const BANK_RATE = 5;

function idleHome(t: number, out: THREE.Vector3) {
  return out.set(
    BASE.x + Math.sin(t * 0.22) * 0.28, // tiny, slow drift — holds his mark
    BASE.y + Math.sin(t * 0.34 + 1.3) * 0.34,
    BASE.z + Math.cos(t * 0.28) * 0.3
  );
}

export default function FloatingAstronaut({
  quality,
}: {
  quality: "high" | "mid" | "low";
}) {
  const { scene, animations } = useGLTF(MODEL_URL);
  const setCursorHover = useApp((s) => s.setCursorHover);
  const { camera, gl } = useThree();

  const outer = useRef<THREE.Group>(null); // pinned at the section anchor
  const inner = useRef<THREE.Group>(null); // carries the physics transform
  const figure = useRef<THREE.Group>(null); // model + skeletal-animation target

  const { actions } = useAnimations(animations, figure);

  // physics state (anchor-local space)
  const pos = useRef(new THREE.Vector3().copy(BASE));
  const vel = useRef(new THREE.Vector3());
  const drag = useRef(false);
  const inSection = useRef(false);
  const wasVisible = useRef(false);
  const bank = useRef(0);
  const grabOffset = useRef(new THREE.Vector3()); // worldObj − worldHit at grab
  const plane = useRef(new THREE.Plane());

  // scratch (no per-frame allocation)
  const _home = useRef(new THREE.Vector3());
  const _accel = useRef(new THREE.Vector3());
  const _hit = useRef(new THREE.Vector3());
  const _target = useRef(new THREE.Vector3());
  const _inst = useRef(new THREE.Vector3());
  const _camDir = useRef(new THREE.Vector3());

  // Tone the PBR materials to sit in the scene's lighting + never cull mid-drift.
  useEffect(() => {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      const tune = (m: THREE.Material) => {
        const std = m as THREE.MeshStandardMaterial;
        if ("envMapIntensity" in std) std.envMapIntensity = 1.15;
      };
      const mat = mesh.material;
      if (Array.isArray(mat)) mat.forEach(tune);
      else if (mat) tune(mat);
    });
  }, [scene]);

  // Loop the "wave" clip so he waves hi to the viewer (fall back if absent).
  useEffect(() => {
    const clip =
      actions?.["wave"] ||
      actions?.["floating"] ||
      actions?.["idle"] ||
      (actions && Object.values(actions)[0]);
    if (!clip) return;
    // Slow, smooth wave: ping-pong eases the hand back and forth with no loop
    // snap, so it reads like a relaxed human wave instead of a clipped repeat.
    clip.reset();
    clip.setLoop(THREE.LoopPingPong, Infinity);
    clip.setEffectiveTimeScale(0.35);
    clip.fadeIn(0.7).play();
    return () => {
      clip.fadeOut(0.25);
    };
  }, [actions]);

  // Release on a global pointer-up so a release outside the hit-sphere still
  // lets go (the throw stays in `vel`).
  useEffect(() => {
    const end = () => {
      if (!drag.current) return;
      drag.current = false;
      setCursorHover(false);
    };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, [gl, setCursorHover]);

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!inSection.current) return;
    e.stopPropagation();
    drag.current = true;
    setCursorHover(true); // keep the custom ring enlarged while dragging
    const worldNow = _home.current.copy(pos.current).add(ANCHOR);
    camera.getWorldDirection(_camDir.current);
    plane.current.setFromNormalAndCoplanarPoint(_camDir.current, worldNow);
    // Offset from the same plane the drag uses → no first-frame pop.
    if (e.ray.intersectPlane(plane.current, _hit.current)) {
      grabOffset.current.subVectors(worldNow, _hit.current);
    } else {
      grabOffset.current.subVectors(worldNow, e.point);
    }
    vel.current.set(0, 0, 0);
    // Capture only mouse pointers so touch-scroll is never swallowed.
    if (e.pointerType === "mouse") {
      try {
        gl.domElement.setPointerCapture(e.pointerId);
      } catch {
        /* best-effort */
      }
    }
  };

  const onPointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (!inSection.current) return;
    e.stopPropagation();
    setCursorHover(true);
  };

  const onPointerOut = () => {
    if (drag.current) return;
    setCursorHover(false);
  };

  useFrame((state, delta) => {
    if (!outer.current || !inner.current) return;
    const dt = Math.min(delta, 0.05);

    // section visibility / interactivity gate
    const { dist } = sectionProgress(scrollRef.current, SECTION_INDEX);
    const visible = Math.abs(dist) < RANGE;
    outer.current.visible = visible;
    inSection.current = visible;
    if (!visible) {
      // clear stuck hover/cursor once on the visible→hidden edge
      if (wasVisible.current) {
        drag.current = false;
        setCursorHover(false);
        wasVisible.current = false;
      }
      return;
    }
    wasVisible.current = true;

    const t = state.clock.elapsedTime;

    if (drag.current) {
      // Rebuild the plane every frame from the LIVE camera (CameraRig moves it
      // constantly) so the grabbed point stays locked under the cursor.
      const worldNow = _home.current.copy(pos.current).add(ANCHOR);
      state.camera.getWorldDirection(_camDir.current);
      plane.current.setFromNormalAndCoplanarPoint(_camDir.current, worldNow);
      state.raycaster.setFromCamera(state.pointer, state.camera);
      if (state.raycaster.ray.intersectPlane(plane.current, _hit.current)) {
        _target.current.copy(_hit.current).add(grabOffset.current).sub(ANCHOR);
        _inst.current
          .subVectors(_target.current, pos.current)
          .multiplyScalar(1 / dt);
        if (_inst.current.length() > MAX_THROW)
          _inst.current.setLength(MAX_THROW);
        vel.current.lerp(_inst.current, 1 - Math.exp(-VEL_SMOOTH_RATE * dt));
        pos.current.lerp(_target.current, 1 - Math.exp(-FOLLOW_RATE * dt));
      }
    } else {
      // Spring back toward the drifting idle orbit, carrying momentum.
      idleHome(t, _home.current);
      // As the camera dives out toward the next section it sweeps in and turns
      // RIGHT past us — so slide LEFT (and a touch down) out of its path instead
      // of being flown through. Ramps in only on the way OUT (dist > 0).
      const leave = smoothstep(0, 0.55, Math.max(0, dist));
      _home.current.x -= leave * 6.5;
      _home.current.y -= leave * 0.8;
      _accel.current
        .subVectors(_home.current, pos.current)
        .multiplyScalar(STIFFNESS);
      vel.current.addScaledVector(_accel.current, dt);
      vel.current.multiplyScalar(Math.exp(-FRICTION * dt));
      pos.current.addScaledVector(vel.current, dt);
    }

    inner.current.position.copy(pos.current);

    // Gentle lean toward horizontal travel — a subtle human shift, not a tilt
    const targetBank = THREE.MathUtils.clamp(-vel.current.x * 0.03, -0.22, 0.22);
    bank.current += (targetBank - bank.current) * (1 - Math.exp(-BANK_RATE * dt));
    inner.current.rotation.z = bank.current;
  });

  if (quality === "low") return null; // never mounts on mobile/low-power

  return (
    <group ref={outer} position={ANCHOR.toArray()} visible={false}>
      <group ref={inner}>
        <group
          ref={figure}
          scale={MODEL_SCALE}
          position={[0, -MODEL_CENTER_Y * MODEL_SCALE, 0]}
          rotation={[0, BASE_YAW, 0]}
        >
          <primitive object={scene} />
        </group>

        {/* invisible hit-sphere — easy to grab anywhere on his body */}
        <mesh
          onPointerDown={onPointerDown}
          onPointerOver={onPointerOver}
          onPointerOut={onPointerOut}
        >
          <sphereGeometry args={[2.7, 16, 16]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* dedicated 3-point rig so the suit detail reads crisp against the fog */}
        <pointLight color="#ffffff" intensity={2.4} distance={10} decay={2} position={[2.4, 2.6, 3.2]} />
        <pointLight color={HEX.amber} intensity={2.6} distance={10} decay={2} position={[-2.6, 0.6, -2.2]} />
        <pointLight color={HEX.ice} intensity={1.1} distance={9} decay={2} position={[1.4, -1.8, 1.2]} />
      </group>
    </group>
  );
}
