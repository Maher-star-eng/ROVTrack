/**
 * Bioluminescence.jsx
 * 25 glowing drifting orbs. Each pulses its emissive intensity and drifts on a
 * pseudo-noise path, wrapping at the scene boundaries. On capable GPUs each orb
 * also carries a small PointLight; on low-end GPUs the lights are dropped.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const COLORS = ['#0055ff', '#00ff88', '#aa00ff', '#00ffcc', '#ff4488'];

export default function Bioluminescence({ lowEnd = false }) {
  const group = useRef();

  const orbs = useMemo(
    () =>
      Array.from({ length: 25 }, (_, i) => ({
        x: THREE.MathUtils.randFloat(-18, 18),
        y: THREE.MathUtils.randFloat(-5, 2),
        z: THREE.MathUtils.randFloat(-25, -4),
        color: COLORS[i % COLORS.length],
        speed: 0.003 + Math.random() * 0.005,
        pulseFreq: 0.5 + Math.random() * 1.5,
        seed: Math.random() * Math.PI * 2,
        lightIntensity: 0.2 + Math.random() * 0.3,
        lightDistance: 1.5 + Math.random() * 1.5,
      })),
    []
  );

  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    group.current.children.forEach((child, i) => {
      const o = orbs[i];
      o.x += Math.sin(t * 0.2 + o.seed) * o.speed;
      o.y += Math.cos(t * 0.17 + o.seed) * o.speed * 0.6;
      o.z += Math.sin(t * 0.13 + o.seed * 2) * o.speed;
      if (o.x < -18) o.x = 18; if (o.x > 18) o.x = -18;
      if (o.y < -5) o.y = 2; if (o.y > 2) o.y = -5;
      if (o.z < -25) o.z = -4; if (o.z > -4) o.z = -25;
      child.position.set(o.x, o.y, o.z);
      const mat = child.children[0]?.material;
      if (mat) mat.emissiveIntensity = 0.4 + Math.sin(t * o.pulseFreq + o.seed) * 0.35;
    });
  });

  return (
    <group ref={group}>
      {orbs.map((o, i) => (
        <group key={i} position={[o.x, o.y, o.z]}>
          <mesh>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshStandardMaterial color={o.color} emissive={o.color} emissiveIntensity={0.5} toneMapped={false} />
          </mesh>
          {!lowEnd && <pointLight color={o.color} intensity={o.lightIntensity} distance={o.lightDistance} />}
        </group>
      ))}
    </group>
  );
}
