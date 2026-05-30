/**
 * ROV.jsx
 * The ROV, built entirely from Three.js primitives (no external models), plus a
 * 4-state patrol state machine driven inside useFrame with lerp interpolation:
 *
 *   PATROL_RIGHT -> TURN_AROUND -> PATROL_LEFT -> TURN_AROUND -> APPROACH_CAMERA -> repeat
 *
 * On APPROACH the ROV surges toward the viewer and brightens its headlights;
 * it writes 'APPROACH' to the rov store so UI panels gain their glow.
 */

import { forwardRef, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useRovStore } from '../store/rovStore';

const lerp = THREE.MathUtils.lerp;

/** Durations (seconds) for each state. */
const DUR = { PATROL_RIGHT: 9, TURN_AROUND: 1.8, PATROL_LEFT: 9, APPROACH_CAMERA: 5 };

/** Three-blade fan used inside each thruster housing. */
function ThrusterFan({ fanRef }) {
  return (
    <group ref={fanRef}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
          <boxGeometry args={[0.18, 0.025, 0.04]} />
          <meshStandardMaterial color="#2a3a4a" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

const ROV = forwardRef(function ROV(_props, ref) {
  const setRovState = useRovStore((s) => s.setRovState);

  // Blade fan refs (4 thrusters).
  const fans = [useRef(), useRef(), useRef(), useRef()];
  const headlightL = useRef();
  const headlightR = useRef();

  // State machine bookkeeping.
  const sm = useRef({
    state: 'PATROL_RIGHT',
    t: 0,
    approachAlternate: false,
    fanSpeed: 1,
  });
  const baseY = 0.2;

  // Tether curve (built once).
  const tetherGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.1, -0.45),
      new THREE.Vector3(0.1, 0.6, -1.3),
      new THREE.Vector3(-0.2, 1.4, -2.4),
      new THREE.Vector3(0.3, 2.6, -3.6),
    ]);
    return new THREE.TubeGeometry(curve, 20, 0.018, 8, false);
  }, []);

  useFrame((state, delta) => {
    const g = ref.current;
    if (!g) return;
    const m = sm.current;
    m.t += delta;

    // Frame-rate-aware smoothing amount (~0.04 per 60fps frame).
    const k = 1 - Math.pow(1 - 0.04, Math.max(1, delta * 60));

    let targetX = g.position.x;
    let targetZ = g.position.z;
    let targetRotY = g.rotation.y;
    let targetRotZ = g.rotation.z;
    let targetLight = 2.5;

    switch (m.state) {
      case 'PATROL_RIGHT':
        targetX = 7; targetZ = -9; targetRotY = -0.15; targetRotZ = 0.04;
        m.fanSpeed = 1;
        if (m.t >= DUR.PATROL_RIGHT) { m.state = 'TURN_AROUND'; m.t = 0; }
        break;
      case 'TURN_AROUND':
        targetRotY = Math.PI;
        m.fanSpeed = 0.4;
        if (m.t >= DUR.TURN_AROUND) {
          m.t = 0;
          m.state = m.approachAlternate ? 'APPROACH_CAMERA' : 'PATROL_LEFT';
        }
        break;
      case 'PATROL_LEFT':
        targetX = -7; targetZ = -9; targetRotY = Math.PI + 0.15; targetRotZ = -0.04;
        m.fanSpeed = 1;
        if (m.t >= DUR.PATROL_LEFT) { m.state = 'TURN_AROUND'; m.t = 0; m.approachAlternate = true; }
        break;
      case 'APPROACH_CAMERA':
        targetRotY = 0; targetRotZ = 0;
        targetZ = m.t < DUR.APPROACH_CAMERA - 1.4 ? -2.5 : -9;
        targetLight = m.t < DUR.APPROACH_CAMERA - 1.0 ? 5.0 : 2.5;
        m.fanSpeed = 1.4;
        if (m.t >= DUR.APPROACH_CAMERA) {
          m.t = 0;
          m.approachAlternate = false;
          m.state = 'PATROL_RIGHT';
        }
        break;
      default:
        break;
    }

    // Publish PATROL vs APPROACH to the UI store.
    setRovState(m.state === 'APPROACH_CAMERA' ? 'APPROACH' : 'PATROL');

    // Smooth interpolation toward targets.
    g.position.x = lerp(g.position.x, targetX, k);
    g.position.z = lerp(g.position.z, targetZ, k);
    g.rotation.y = lerp(g.rotation.y, targetRotY, k);
    g.rotation.z = lerp(g.rotation.z, targetRotZ, k);

    // Passive motion layered on top.
    const e = state.clock.elapsedTime;
    g.position.y = baseY + Math.sin(e * 0.4) * 0.09;
    g.rotation.x = Math.sin(e * 0.3) * 0.022;

    // Headlight intensity lerp.
    if (headlightL.current) headlightL.current.intensity = lerp(headlightL.current.intensity, targetLight, k);
    if (headlightR.current) headlightR.current.intensity = lerp(headlightR.current.intensity, targetLight, k);

    // Spin thruster fans.
    const spin = delta * 14 * m.fanSpeed;
    fans.forEach((fr) => {
      if (fr.current) fr.current.rotation.z += spin;
    });
  });

  // Material presets.
  const chassisMat = { color: '#0e1825', metalness: 0.85, roughness: 0.25 };
  const darkMat = { color: '#0a1520', metalness: 0.9, roughness: 0.3 };
  const strutMat = { color: '#1a2535', metalness: 0.7, roughness: 0.4 };

  return (
    <group ref={ref} position={[0, baseY, -9]}>
      {/* Main chassis */}
      <mesh castShadow>
        <boxGeometry args={[1.4, 0.55, 0.9]} />
        <meshStandardMaterial {...chassisMat} />
      </mesh>

      {/* Top panel */}
      <mesh position={[0, 0.32, 0]}>
        <boxGeometry args={[1.1, 0.08, 0.7]} />
        <meshStandardMaterial color="#0a1520" metalness={0.9} roughness={0.3} />
      </mesh>

      {/* Front face plate (+x is "front") */}
      <mesh position={[0.72, 0, 0]}>
        <boxGeometry args={[0.08, 0.45, 0.75]} />
        <meshStandardMaterial color="#0a1a2a" emissive="#001a2a" emissiveIntensity={0.4} />
      </mesh>

      {/* Camera dome */}
      <mesh position={[0.78, 0.05, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <sphereGeometry args={[0.14, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#88ccff" transparent opacity={0.55} metalness={1} roughness={0} />
      </mesh>

      {/* Vertical corner struts */}
      {[[-0.65, 0.45], [0.65, 0.45], [-0.65, -0.45], [0.65, -0.45]].map(([x, z], i) => (
        <mesh key={`strut-${i}`} position={[x, 0, z]}>
          <cylinderGeometry args={[0.025, 0.025, 0.9, 8]} />
          <meshStandardMaterial {...strutMat} />
        </mesh>
      ))}

      {/* Horizontal side rails */}
      {[[0.3, 0.45], [-0.3, 0.45], [0.3, -0.45], [-0.3, -0.45]].map(([y, z], i) => (
        <mesh key={`rail-${i}`} position={[0, y, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 1.5, 8]} />
          <meshStandardMaterial {...strutMat} />
        </mesh>
      ))}

      {/* Side thruster housings (z-axis) */}
      {[0.5, -0.5].map((z, i) => (
        <group key={`side-${i}`} position={[-0.2, -0.1, z]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 0.3, 16]} />
            <meshStandardMaterial {...darkMat} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.14, 0.025, 8, 16]} />
            <meshStandardMaterial {...darkMat} />
          </mesh>
          <group position={[0, 0, z > 0 ? 0.16 : -0.16]} rotation={[Math.PI / 2, 0, 0]}>
            <ThrusterFan fanRef={fans[i]} />
          </group>
        </group>
      ))}

      {/* Top thrusters (point upward) */}
      {[0.4, -0.4].map((x, i) => (
        <group key={`top-${i}`} position={[x, 0.4, 0]}>
          <mesh>
            <cylinderGeometry args={[0.09, 0.09, 0.22, 16]} />
            <meshStandardMaterial {...darkMat} />
          </mesh>
          <group position={[0, 0.12, 0]}>
            <ThrusterFan fanRef={fans[i + 2]} />
          </group>
        </group>
      ))}

      {/* Headlights */}
      {[[0.74, 0.12, 0.28], [0.74, 0.12, -0.28]].map((p, i) => (
        <mesh key={`hl-${i}`} position={p} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.05, 0.07, 0.06, 16]} />
          <meshStandardMaterial color="#00e5ff" emissive="#00e5ff" emissiveIntensity={2} />
        </mesh>
      ))}

      {/* Robotic arm */}
      <group position={[0.55, -0.28, 0]}>
        <mesh>
          <cylinderGeometry args={[0.04, 0.04, 0.2, 8]} />
          <meshStandardMaterial color="#0e1825" metalness={0.8} roughness={0.3} />
        </mesh>
        <group position={[0.05, -0.12, 0]} rotation={[0, 0, -0.5]}>
          <mesh position={[0, -0.12, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.3, 8]} />
            <meshStandardMaterial color="#0e1825" metalness={0.8} roughness={0.3} />
          </mesh>
          <group position={[0, -0.26, 0]} rotation={[0, 0, 0.4]}>
            <mesh position={[0, -0.08, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.2, 8]} />
              <meshStandardMaterial color="#0e1825" metalness={0.8} roughness={0.3} />
            </mesh>
            {/* Claw fingers */}
            <mesh position={[0.03, -0.2, 0.02]} rotation={[0, 0, 0.2]}>
              <boxGeometry args={[0.06, 0.025, 0.04]} />
              <meshStandardMaterial color="#0e1825" metalness={0.8} />
            </mesh>
            <mesh position={[0.03, -0.2, -0.02]} rotation={[0, 0, 0.2]}>
              <boxGeometry args={[0.06, 0.025, 0.04]} />
              <meshStandardMaterial color="#0e1825" metalness={0.8} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Tether cable */}
      <mesh geometry={tetherGeo}>
        <meshStandardMaterial color="#1a2a1a" metalness={0.3} roughness={0.8} />
      </mesh>

      {/* ROV lights (move with the group) */}
      <pointLight ref={headlightL} color="#00e5ff" intensity={2.5} distance={10} position={[0.8, 0.12, 0.28]} />
      <pointLight ref={headlightR} color="#00e5ff" intensity={2.5} distance={10} position={[0.8, 0.12, -0.28]} />
      <pointLight color="#005577" intensity={0.8} distance={4} position={[0, -0.4, 0]} />
    </group>
  );
});

export default ROV;
