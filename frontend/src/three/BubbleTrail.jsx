/**
 * BubbleTrail.jsx
 * Thruster exhaust bubbles as one InstancedMesh. Bubbles spawn at the ROV's
 * current world position (offset to the rear thrusters), rise, wobble, grow,
 * and fade, then recycle. Tracks the ROV via the shared rovRef.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const COUNT = 200;

export default function BubbleTrail({ rovRef }) {
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const bubbles = useMemo(
    () =>
      Array.from({ length: COUNT }, () => ({
        x: 0, y: -100, z: 0,
        age: Infinity,
        maxAge: 1.6 + Math.random() * 1.2,
        rise: 0.025 + Math.random() * 0.02,
        seed: Math.random() * Math.PI * 2,
      })),
    []
  );

  const spawnCursor = useRef(0);

  useFrame((state, delta) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    const rov = rovRef?.current;

    // Emit a couple of fresh bubbles per frame from the rear thrusters.
    if (rov) {
      for (let s = 0; s < 2; s++) {
        const b = bubbles[spawnCursor.current % COUNT];
        spawnCursor.current++;
        const side = s === 0 ? 0.5 : -0.5;
        b.x = rov.position.x - 0.2 + (Math.random() - 0.5) * 0.1;
        b.y = rov.position.y - 0.1 + (Math.random() - 0.5) * 0.1;
        b.z = rov.position.z + side + (Math.random() - 0.5) * 0.1;
        b.age = 0;
      }
    }

    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      b.age += delta;
      if (b.age >= b.maxAge) {
        dummy.position.set(0, -100, 0);
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      b.y += b.rise;
      b.x += Math.sin(t * 3 + b.seed) * 0.005;
      const lifeT = b.age / b.maxAge;
      const scale = (1 + lifeT * 0.8) * 0.9;
      dummy.position.set(b.x, b.y, b.z);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, COUNT]} frustumCulled={false}>
      <sphereGeometry args={[0.022, 6, 6]} />
      <meshBasicMaterial color="#bbddff" transparent opacity={0.22} depthWrite={false} />
    </instancedMesh>
  );
}
