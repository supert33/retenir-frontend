'use client'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export function FloatingNotes() {
  const count = 150
  const meshRef = useRef<THREE.InstancedMesh>(null)
  
  // Create a canvas texture that looks like a note
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#f4f4f5'
      ctx.fillRect(0, 0, 512, 512)
      
      // header
      ctx.fillStyle = '#ef4444' // red margin line
      ctx.fillRect(60, 0, 2, 512)
      
      ctx.fillStyle = '#e5e7eb' // horizontal lines
      for (let i = 80; i < 512; i += 32) {
        ctx.fillRect(0, i, 512, 1)
      }
      
      // text
      ctx.fillStyle = '#1f2937'
      ctx.font = 'bold 26px monospace'
      ctx.fillText('Lecture: Deep Learning', 80, 60)
      ctx.font = '20px monospace'
      
      for (let i = 100; i < 480; i += 32) {
        // Random squiggles resembling text
        const textLength = 15 + Math.random() * 20
        const text = Array.from({length: textLength}, () => 'abcdefghijklmnopqrstuvwxyz '[(Math.random() * 27) | 0]).join('')
        ctx.fillText(text, 80, i)
      }

      ctx.fillStyle = '#3b82f6'
      ctx.font = 'italic 18px monospace'
      ctx.fillText('* Verify gradient descent', 80, 220)
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.needsUpdate = true
    return tex
  }, [])

  const dummy = useMemo(() => new THREE.Object3D(), [])
  const particles = useMemo(() => {
    const temp = []
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 60
      const y = (Math.random() - 0.5) * 60
      const z = -(Math.random() * 450) // spread out deeply
      const rx = Math.random() * Math.PI
      const ry = Math.random() * Math.PI
      const rz = Math.random() * Math.PI
      const scale = 0.5 + Math.random() * 1.5
      temp.push({ x, y, z, rx, ry, rz, scale })
    }
    return temp
  }, [count])

  useFrame((state, delta) => {
    if (!meshRef.current) return
    particles.forEach((p, i) => {
      // float slowly
      p.rx += delta * 0.1
      p.ry += delta * 0.15
      p.y += Math.sin(state.clock.elapsedTime * 0.5 + i) * 0.01

      dummy.position.set(p.x, p.y, p.z)
      dummy.rotation.set(p.rx, p.ry, p.rz)
      dummy.scale.setScalar(p.scale)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <planeGeometry args={[3, 4]} />
      <meshStandardMaterial map={texture} side={THREE.DoubleSide} roughness={0.4} />
    </instancedMesh>
  )
}
