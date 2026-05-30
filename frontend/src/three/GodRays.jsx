/**
 * GodRays.jsx
 * Seven volumetric light shafts (additive cones, tips down) gently swaying to
 * suggest sunlight filtering down from the surface.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function GodRays() {
  const group = useRef();
  const shafts = useMemo(
    () =>
      Array.from({ length: 7 }, () => ({
        x: THREE.MathUtils.randFloat(-12, 12),
        z: THREE.MathUtils.randFloat(-20, -5),
        offset: Math.random() * Math.PI * 2,
      })),
    []
  );

  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    group.current.children.forEach((child, i) => {
      const o = shafts[i].offset;
      child.rotation.x = Math.PI + Math.sin(t * 0.08 + o) * 0.06;
      child.rotation.z = Math.sin(t * 0.08 + o) * 0.06;
    });
  });

  return (
    <group ref={group}>
      {shafts.map((s, i) => (
        <mesh key={i} position={[s.x, 14, s.z]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.6, 18, 6, 1, true]} />
          <meshBasicMaterial
            color="#003344"
            transparent
            opacity={0.035}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.BackSide}
          />
        </mesh>
      ))}
    </group>
  );
}
