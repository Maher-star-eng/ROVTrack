/**
 * CoralFormations.jsx
 * 15 procedurally placed seafloor clusters built from cones/cylinders. Pieces
 * are grouped by color into one InstancedMesh per palette entry to keep draw
 * calls low. Uses a seeded RNG (seed = 42) so the layout is stable.
 */

import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';

/** Deterministic RNG (mulberry32). */
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTE = [
  { key: 'coral', color: '#3a0808', emissive: '#200000', emissiveIntensity: 0.05 },
  { key: 'rock', color: '#0a0f14', emissive: '#000000', emissiveIntensity: 0 },
  { key: 'urchin', color: '#1a0a2a', emissive: '#0a0015', emissiveIntensity: 0.08 },
  { key: 'anemone', color: '#1a0f00', emissive: '#ff6600', emissiveIntensity: 0.12 },
  { key: 'brain', color: '#0f1a10', emissive: '#00ff44', emissiveIntensity: 0.06 },
];

function InstancedGroup({ pieces, mat }) {
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    pieces.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.set(p.sx, p.sy, p.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [pieces, dummy]);

  if (!pieces.length) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, pieces.length]} castShadow receiveShadow>
      <coneGeometry args={[0.5, 1, 6]} />
      <meshStandardMaterial
        color={mat.color}
        emissive={mat.emissive}
        emissiveIntensity={mat.emissiveIntensity}
        roughness={0.9}
      />
    </instancedMesh>
  );
}

export default function CoralFormations() {
  const grouped = useMemo(() => {
    const rand = mulberry32(42);
    const buckets = Object.fromEntries(PALETTE.map((p) => [p.key, []]));
    for (let c = 0; c < 15; c++) {
      const cx = -20 + rand() * 40;
      const cz = -22 + rand() * 17;
      const palette = PALETTE[Math.floor(rand() * PALETTE.length)];
      const pieceCount = 4 + Math.floor(rand() * 5);
      for (let p = 0; p < pieceCount; p++) {
        const height = 0.2 + rand() * 0.9;
        buckets[palette.key].push({
          x: cx + (rand() - 0.5) * 1.2,
          y: -7 + height / 2,
          z: cz + (rand() - 0.5) * 1.2,
          rx: (rand() - 0.5) * 0.3,
          ry: rand() * Math.PI * 2,
          rz: (rand() - 0.5) * 0.3,
          sx: 0.08 + rand() * 0.32,
          sy: height,
          sz: 0.08 + rand() * 0.32,
        });
      }
    }
    return buckets;
  }, []);

  return (
    <group>
      {PALETTE.map((mat) => (
        <InstancedGroup key={mat.key} pieces={grouped[mat.key]} mat={mat} />
      ))}
    </group>
  );
}
