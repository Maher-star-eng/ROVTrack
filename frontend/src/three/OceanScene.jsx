/**
 * OceanScene.jsx
 * Persistent full-screen Three.js ocean. Sets up the camera, fog, lighting,
 * post-processing (with low-end graceful degradation), tab-visibility pausing,
 * and renders every generative element + the ROV.
 *
 * The Canvas is fixed behind all UI (z-index 0, pointer-events none).
 */

import { useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import {
  EffectComposer, Bloom, ChromaticAberration, DepthOfField, Vignette,
} from '@react-three/postprocessing';
import { useRovStore } from '../store/rovStore';

import ROV from './ROV';
import MarineSnow from './MarineSnow';
import BubbleTrail from './BubbleTrail';
import Seafloor from './Seafloor';
import GodRays from './GodRays';
import CoralFormations from './CoralFormations';
import Bioluminescence from './Bioluminescence';
import FishSchools from './FishSchools';

/** Detects GPU tier once and stores it, then renders scene contents. */
function SceneContents() {
  const { gl } = useThree();
  const setLowEnd = useRovStore((s) => s.setLowEnd);
  const [lowEnd, setLocalLowEnd] = useState(false);
  const rovRef = useRef();

  useEffect(() => {
    const low = gl.capabilities.maxTextureSize < 4096;
    setLocalLowEnd(low);
    setLowEnd(low);
    gl.toneMappingExposure = 0.9;
  }, [gl, setLowEnd]);

  return (
    <>
      <fogExp2 attach="fog" args={['#010d15', 0.018]} />
      <color attach="background" args={['#010d15']} />

      {/* Ambient lighting */}
      <ambientLight color="#0a2a3a" intensity={0.4} />
      <directionalLight
        color="#003355"
        intensity={0.6}
        position={[0, 12, -4]}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      <Seafloor lowEnd={lowEnd} />
      <CoralFormations />
      {!lowEnd && <GodRays />}
      <Bioluminescence lowEnd={lowEnd} />
      <FishSchools />
      <MarineSnow count={lowEnd ? 200 : 700} />

      <ROV ref={rovRef} />
      <BubbleTrail rovRef={rovRef} />

      {!lowEnd && (
        <EffectComposer>
          <Bloom intensity={1.1} luminanceThreshold={0.35} luminanceSmoothing={0.7} mipmapBlur />
          <ChromaticAberration offset={[0.0018, 0.0018]} radialModulation modulationOffset={0.4} />
          <DepthOfField focusDistance={0.012} focalLength={0.018} bokehScale={2.0} />
          <Vignette eskil={false} offset={0.35} darkness={0.7} />
        </EffectComposer>
      )}
    </>
  );
}

export default function OceanScene() {
  const [frameloop, setFrameloop] = useState('always');

  // Pause the render loop when the tab is hidden.
  useEffect(() => {
    const onVisibility = () => setFrameloop(document.hidden ? 'never' : 'always');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  return (
    <div className="three-canvas">
      <Canvas
        frameloop={frameloop}
        shadows
        dpr={[1, 1.75]}
        camera={{ fov: 60, position: [0, 0, 0.1], rotation: [-0.14, 0, 0], near: 0.1, far: 120 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 0.9;
        }}
      >
        <SceneContents />
      </Canvas>
    </div>
  );
}
