'use client'
import { useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment } from '@react-three/drei'
import * as THREE from 'three'

function ClothPaper({ position, initialRotation }: { position: [number, number, number], initialRotation: [number, number, number] }) {
  const meshRef = useRef<THREE.Mesh>(null)
  const materialRef = useRef<THREE.ShaderMaterial>(null)
  
  // Custom shader for wavy cloth movement and notebook paper lines
  const shaderArgs = useMemo(() => {
    return {
      uniforms: {
        time: { value: 0 },
        colorMap: { value: new THREE.Color('#F6F3EC') },
        lineColor: { value: new THREE.Color('rgba(160,190,220,0.55)') },
        marginColor: { value: new THREE.Color('rgba(220,140,140,0.45)') }
      },
      vertexShader: `
        varying vec2 vUv;
        uniform float time;
        void main() {
          vUv = uv;
          vec3 pos = position;
          // Very slow, gentle rippling
          float wave1 = sin(pos.x * 2.0 + time * 0.5) * 0.3;
          float wave2 = cos(pos.y * 3.0 + time * 0.3) * 0.3;
          pos.z += wave1 + wave2;
          
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform vec3 colorMap;
        uniform vec3 lineColor;
        uniform vec3 marginColor;
        
        void main() {
          vec3 baseColor = colorMap;
          
          // Draw ruled lines (horizontal)
          float lineSpacing = 14.0;
          float linePattern = fract(vUv.y * lineSpacing);
          if (linePattern < 0.03 && vUv.x > 0.15) {
            baseColor = mix(baseColor, lineColor, 0.6);
          }
          
          // Draw margin line (vertical)
          if (abs(vUv.x - 0.15) < 0.005) {
            baseColor = mix(baseColor, marginColor, 0.7);
          }
          
          // Shadow edges
          float edgeShadow = 1.0 - smoothstep(0.95, 1.0, vUv.x) * smoothstep(0.95, 1.0, vUv.y);
          baseColor *= edgeShadow;
          
          // Overall opacity for background subtlety
          gl_FragColor = vec4(baseColor, 0.12);
        }
      `
    }
  }, [])

  const phaseOffset = useMemo(() => Math.random() * Math.PI * 2, [])
  const driftSpeed = useMemo(() => ({ x: (Math.random() - 0.5) * 0.004, y: (Math.random() - 0.5) * 0.004 }), [])

  useFrame((state) => {
    if (!meshRef.current || !materialRef.current) return
    const t = state.clock.elapsedTime
    materialRef.current.uniforms.time.value = t + phaseOffset
    
    // Slow drift & rotate
    meshRef.current.position.x += driftSpeed.x
    meshRef.current.position.y += driftSpeed.y
    meshRef.current.rotation.x += driftSpeed.y * 0.5
    meshRef.current.rotation.y += driftSpeed.x * 0.5
    
    // Smooth wraparound screen bounds
    if (meshRef.current.position.x > 15) meshRef.current.position.x = -15
    if (meshRef.current.position.x < -15) meshRef.current.position.x = 15
    if (meshRef.current.position.y > 10) meshRef.current.position.y = -10
    if (meshRef.current.position.y < -10) meshRef.current.position.y = 10
  })

  return (
    <mesh ref={meshRef} position={position} rotation={initialRotation}>
      <planeGeometry args={[4, 5.5, 32, 32]} />
      <shaderMaterial 
        ref={materialRef}
        args={[shaderArgs]}
        transparent={true}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  )
}

function Scene() {
  // Generate 8 pages scattered in space
  const pages = useMemo(() => {
    return Array.from({ length: 8 }).map((_, i) => ({
      id: i,
      pos: [
        (Math.random() - 0.5) * 25, 
        (Math.random() - 0.5) * 15, 
        (Math.random() - 0.5) * 10 - 5
      ] as [number, number, number],
      rot: [
        (Math.random() - 0.5) * Math.PI,
        (Math.random() - 0.5) * Math.PI,
        (Math.random() - 0.5) * Math.PI
      ] as [number, number, number]
    }))
  }, [])

  return (
    <>
      <ambientLight intensity={1.5} />
      <directionalLight position={[10, 20, 10]} intensity={2} />
      {pages.map(page => (
        <ClothPaper key={page.id} position={page.pos} initialRotation={page.rot} />
      ))}
      <Environment preset="city" />
    </>
  )
}

export function ClothNotes() {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', background: '#050505' }}>
      <Canvas camera={{ position: [0, 0, 15], fov: 45 }}>
        <Scene />
      </Canvas>
    </div>
  )
}
