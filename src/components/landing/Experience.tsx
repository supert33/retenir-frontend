'use client'
import { useScroll } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FloatingNotes } from './FloatingNotes'
import { TunnelSections } from './TunnelSections'
import { RetenirTitle } from './RetenirTitle'

export function Experience() {
  const scroll = useScroll()

  useFrame((state, delta) => {
    // Map scroll offset (0 to 1) to camera Z position
    // We scroll from Z = 20 inside to deep down to -460
    const targetZ = 35 - scroll.offset * 495
    state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, targetZ, 4, delta)
    
    // Smooth mouse sway
    const targetX = (state.pointer.x * Math.PI) / 30
    const targetY = (state.pointer.y * Math.PI) / 30
    state.camera.rotation.y = THREE.MathUtils.damp(state.camera.rotation.y, -targetX, 2, delta)
    state.camera.rotation.x = THREE.MathUtils.damp(state.camera.rotation.x, targetY, 2, delta)
  })

  return (
    <>
      <ambientLight intensity={1.5} />
      <directionalLight position={[10, 20, 10]} intensity={3} color="#ffffff" />
      <directionalLight position={[-10, -20, -10]} intensity={1.5} color="#555555" />

      {/* Environment */}
      <fog attach="fog" args={['#050505', 10, 100]} />

      <FloatingNotes />
      <RetenirTitle />
      <TunnelSections />
    </>
  )
}
