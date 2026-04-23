'use client'
import { useRef, useMemo, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`

// High-contrast monochrome fluid with film grain + aggressive mouse interaction
const fragmentShader = `
  uniform float time;
  uniform vec2 resolution;
  uniform vec2 pointer;
  uniform float pointerVelocity;
  varying vec2 vUv;

  // Improved hash for less banding
  vec3 hash33(vec3 p3) {
    p3 = fract(p3 * vec3(.1031,.1030,.0973));
    p3 += dot(p3, p3.yxz + 33.33);
    return fract((p3.xxy + p3.yxx) * p3.zyx);
  }

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  // Smooth noise
  float noise(vec2 x) {
    vec2 i = floor(x);
    vec2 f = fract(x);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  // Layered FBM with domain warping
  float fbm(vec2 x) {
    float v = 0.0;
    float a = 0.5;
    vec2 shift = vec2(100.0);
    mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
    for (int i = 0; i < 6; ++i) {
      v += a * noise(x);
      x = rot * x * 2.0 + shift;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    vec2 p = uv * 2.0 - 1.0;
    p.x *= resolution.x / resolution.y;

    // Mouse influence — much more aggressive
    vec2 mp = (pointer * 2.0 - 1.0) * vec2(resolution.x / resolution.y, 1.0);
    vec2 mouseDist = p - mp;
    float mouseLen = length(mouseDist);
    float mouseInfluence = exp(-mouseLen * mouseLen * 1.5) * (1.0 + pointerVelocity * 3.0);

    // Domain warping — creates the ink-in-water look
    float t = time * 0.12;
    
    vec2 q = vec2(
      fbm(p + t * 0.3),
      fbm(p + vec2(5.2, 1.3) + t * 0.2)
    );

    // Mouse warps the domain
    vec2 warpedP = p + q * 1.2 + mouseDist * mouseInfluence * 0.8;
    
    vec2 r = vec2(
      fbm(warpedP + q * 1.0 + vec2(1.7, 9.2) + t * 0.25),
      fbm(warpedP + q * 1.0 + vec2(8.3, 2.8) + t * 0.2)
    );

    float f = fbm(warpedP + r * 1.5);

    // Monochrome palette with subtle warm/cool shifts
    // Base: near-black
    vec3 color = vec3(0.02, 0.02, 0.025);
    
    // Layer 1: dark charcoal with slight warmth
    color = mix(color, vec3(0.06, 0.055, 0.05), clamp(f * f * 4.0, 0.0, 1.0));
    
    // Layer 2: mid-grey with cool tint
    color = mix(color, vec3(0.12, 0.11, 0.14), clamp(length(q) * 0.8, 0.0, 1.0));
    
    // Layer 3: bright highlight streaks
    color = mix(color, vec3(0.25, 0.22, 0.28), clamp(length(r.x) * 0.6, 0.0, 1.0));

    // Mouse glow — white-ish, not purple
    float glow = mouseInfluence * 0.35;
    color += vec3(0.15, 0.14, 0.18) * glow;

    // Strong vignette
    float vignette = 1.0 - length(p) * 0.35;
    vignette = clamp(vignette, 0.0, 1.0);
    vignette = vignette * vignette;
    color *= vignette;

    // Apply contrast curve
    color = (f * f * f + 0.6 * f * f + 0.5 * f) * color;

    // Film grain
    vec3 grainSeed = hash33(vec3(gl_FragCoord.xy, fract(time * 60.0)));
    float grain = (grainSeed.x - 0.5) * 0.06;
    color += grain;

    // Subtle speckle particles
    float speckle = step(0.997, hash(floor(gl_FragCoord.xy * 0.5) + floor(time * 2.0)));
    color += speckle * 0.15 * vignette;

    gl_FragColor = vec4(max(color, 0.0), 1.0);
  }
`

export function LiquidBackground() {
  const materialRef = useRef<THREE.ShaderMaterial>(null)
  const { size } = useThree()

  const pointerSmooth = useMemo(() => new THREE.Vector2(0.5, 0.5), [])
  const pointerTarget = useMemo(() => new THREE.Vector2(0.5, 0.5), [])
  const pointerPrev = useMemo(() => new THREE.Vector2(0.5, 0.5), [])
  const velocityRef = useRef(0)

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      pointerTarget.set(e.clientX / window.innerWidth, 1.0 - e.clientY / window.innerHeight)
    }
    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [pointerTarget])

  const uniforms = useMemo(
    () => ({
      time: { value: 0 },
      resolution: { value: new THREE.Vector2(size.width, size.height) },
      pointer: { value: pointerSmooth },
      pointerVelocity: { value: 0 },
    }),
    [size, pointerSmooth]
  )

  useFrame((_state, delta) => {
    if (materialRef.current) {
      materialRef.current.uniforms.time.value += delta * 0.3

      // Track velocity
      const dx = pointerTarget.x - pointerPrev.x
      const dy = pointerTarget.y - pointerPrev.y
      const vel = Math.sqrt(dx * dx + dy * dy)
      velocityRef.current += (vel * 50 - velocityRef.current) * 0.1
      pointerPrev.copy(pointerTarget)

      // Smooth pointer
      pointerSmooth.lerp(pointerTarget, 0.04)
      materialRef.current.uniforms.pointer.value = pointerSmooth
      materialRef.current.uniforms.pointerVelocity.value = velocityRef.current
    }
  })

  useEffect(() => {
    if (materialRef.current) {
      materialRef.current.uniforms.resolution.value.set(size.width, size.height)
    }
  }, [size])

  return (
    <mesh>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  )
}
