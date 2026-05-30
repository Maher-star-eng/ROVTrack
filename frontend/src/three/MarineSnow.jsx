/**
 * MarineSnow.jsx
 * Drifting marine snow as a single InstancedMesh. Particles fall slowly, drift
 * sideways on a sine wave, and recycle to the top when they sink out of view.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function MarineSnow({ count = 700 }) {
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: THREE.MathUtils.randFloat(-22, 22),
        y: THREE.MathUtils.randFloat(8, 14),
        z: THREE.MathUtils.randFloat(-28, 4),
        fall: 0.008 + Math.random() * 0.006,
        freq: 0.5 + Math.random() * 2,
        offset: Math.random() * Math.PI * 2,
      });
    }
    return arr;
  }, [count]);

  useFrame((state) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.y -= p.fall;
      p.x += Math.sin(t * p.freq + p.offset) * 0.002;
      if (p.y < -6) {
        p.y = 14;
        p.x = THREE.MathUtils.randFloat(-22, 22);
        p.z = THREE.MathUtils.randFloat(-28, 4);
      }
      dummy.position.set(p.x, p.y, p.z);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[0.012, 4, 4]} />
      <meshBasicMaterial color="#aaddff" transparent opacity={0.35} />
    </instancedMesh>
  );
}
