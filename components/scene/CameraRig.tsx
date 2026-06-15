"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { cameraAt } from "@/lib/layout";
import { scrollRef, pointerRef } from "@/lib/store";
import { damp } from "@/lib/hooks";

export default function CameraRig() {
  const { camera, size } = useThree();

  // Responsive field of view — widen on portrait/narrow screens so the
  // off-centre compositions (e.g. the AK monogram) always stay in frame.
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    cam.fov = aspect < 0.7 ? 82 : aspect < 1.0 ? 68 : aspect < 1.4 ? 60 : 55;
    cam.updateProjectionMatrix();
  }, [camera, size]);
  const lookTarget = useRef(new THREE.Vector3(0, 0, 0));
  const curPos = useRef(new THREE.Vector3(0, 0.4, 9.5));
  const px = useRef(0);
  const py = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { pos, look } = cameraAt(scrollRef.current);

    // Pointer parallax — eased
    px.current = damp(px.current, pointerRef.current.x, 3, dt);
    py.current = damp(py.current, pointerRef.current.y, 3, dt);

    // Subtle cinematic breathing
    const t = performance.now() * 0.001;
    const breatheY = Math.sin(t * 0.5) * 0.12;
    const breatheX = Math.cos(t * 0.37) * 0.1;

    const targetX = pos[0] + px.current * 1.4 + breatheX;
    const targetY = pos[1] + py.current * 0.9 + breatheY;
    const targetZ = pos[2];

    curPos.current.x = damp(curPos.current.x, targetX, 4.5, dt);
    curPos.current.y = damp(curPos.current.y, targetY, 4.5, dt);
    curPos.current.z = damp(curPos.current.z, targetZ, 5.5, dt);
    camera.position.copy(curPos.current);

    lookTarget.current.x = damp(lookTarget.current.x, look[0] + px.current * 0.5, 4, dt);
    lookTarget.current.y = damp(lookTarget.current.y, look[1] + py.current * 0.35, 4, dt);
    lookTarget.current.z = damp(lookTarget.current.z, look[2], 4, dt);
    camera.lookAt(lookTarget.current);
  });

  return null;
}
