/**
 * FishSchools.jsx
 * Three schools of 10 fish each, far in the background. Each school follows a
 * large elliptical orbit; fish are offset around the school center and wag their
 * tails. One InstancedMesh per school.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const SCHOOLS = 3;
const FISH = 10;

function School({ config }) {
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const fish = useMemo(
    () =>
      Array.from({ length: FISH }, () => ({
        ox: (Math.random() - 0.5),
        oy: (Math.random() - 0.5),
        oz: (Math.random() - 0.5),
      })),
    []
  );

  useFrame((state) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    const angle = t * config.speed + config.phase;
    const cx = Math.cos(angle) * config.radius;
    const cz = config.zOffset + Math.sin(angle) * config.radius * 0.5;
    const heading = angle + Math.PI / 2;

    for (let i = 0; i < FISH; i++) {
      const f = fish[i];
      dummy.position.set(cx + f.ox, config.y + f.oy, cz + f.oz);
      dummy.rotation.set(0, heading, Math.sin(t * 5 + i) * 0.08);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, FISH]} frustumCulled={false}>
      <boxGeometry args={[0.18, 0.04, 0.09]} />
      <meshStandardMaterial color="#1a2a3a" metalness={0.5} roughness={0.5} />
    </instancedMesh>
  );
}

export default function FishSchools() {
  const configs = useMemo(
    () =>
      Array.from({ length: SCHOOLS }, (_, i) => ({
        radius: 8 + Math.random() * 6,
        speed: (0.003 + Math.random() * 0.003) * 60,
        phase: (i / SCHOOLS) * Math.PI * 2,
        zOffset: -18 - Math.random() * 7,
        y: THREE.MathUtils.randFloat(-3, 3),
      })),
    []
  );

  return (
    <group>
      {configs.map((c, i) => (
        <School key={i} config={c} />
      ))}
    </group>
  );
}
