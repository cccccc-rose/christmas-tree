import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const AREA = { x: 26, y: 18, z: 26 }

// Gently falling, swaying snow flakes that wrap around when they hit the floor.
export default function Snow({ count }) {
  const ref = useRef()
  const { geometry, speed } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const speed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * AREA.x
      pos[i * 3 + 1] = (Math.random() - 0.5) * AREA.y
      pos[i * 3 + 2] = (Math.random() - 0.5) * AREA.z
      speed[i] = 0.4 + Math.random() * 0.9
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return { geometry: g, speed }
  }, [count])

  const texture = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d')
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(0.4, 'rgba(255,255,255,0.5)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(c)
  }, [])

  useFrame(({ clock }, delta) => {
    const pos = geometry.attributes.position.array
    const t = clock.elapsedTime
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] -= speed[i] * delta
      pos[i * 3] += Math.sin(t * 0.7 + i) * 0.004
      if (pos[i * 3 + 1] < -AREA.y / 2) pos[i * 3 + 1] = AREA.y / 2
    }
    geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial map={texture} size={0.12} transparent opacity={0.85} depthWrite={false} sizeAttenuation color="#dfe9ff" />
    </points>
  )
}
