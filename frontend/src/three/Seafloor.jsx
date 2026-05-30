/**
 * Seafloor.jsx
 * The ocean floor: a dark base plane plus an additive caustic overlay driven by
 * an animated Voronoi/cellular-noise fragment shader.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  vec2 voronoi(vec2 p) {
    vec2 g = floor(p), f = fract(p), res = vec2(8.0);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 b = vec2(float(i), float(j));
      vec2 r = b - f + fract(sin(dot(g + b, vec2(127.1, 311.7))) * 43758.5453);
      r += 0.3 * sin(uTime * 0.4 + 6.2831 * fract(sin(dot(g + b, vec2(57.1, 31.7))) * 43758.5453));
      float d = dot(r, r);
      if (d < res.x) { res.y = res.x; res.x = d; }
      else if (d < res.y) { res.y = d; }
    }
    return res;
  }
  void main() {
    vec2 uv = vUv * 6.0 + vec2(uTime * 0.04, uTime * 0.03);
    vec2 v  = voronoi(uv);
    float c = smoothstep(0.0, 0.15, v.y - v.x);
    vec3 col = mix(vec3(0.0, 0.13, 0.17), vec3(0.0, 0.9, 1.0), c * 0.6);
    gl_FragColor = vec4(col, c * 0.22);
  }
`;

export default function Seafloor({ lowEnd = false }) {
  const matRef = useRef();
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame((_, delta) => {
    if (matRef.current) matRef.current.uniforms.uTime.value += delta;
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -7, -10]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#071217" roughness={1} />
      </mesh>

      {!lowEnd && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -6.98, -10]}>
          <planeGeometry args={[60, 60]} />
          <shaderMaterial
            ref={matRef}
            uniforms={uniforms}
            vertexShader={vertexShader}
            fragmentShader={fragmentShader}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      )}
    </group>
  );
}
