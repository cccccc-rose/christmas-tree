import { useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createGlowMaterial } from './glowMaterial'
import { treePoint, scatterPoint, spiralPoint, rand } from './treeShape'

const GREENS = ['#1f8a4c', '#2fb36b', '#63d68f', '#0f6b3a', '#9be7b4']

function buildGeometry(count, pick) {
  const pos = new Float32Array(count * 3)
  const scatter = new Float32Array(count * 3)
  const color = new Float32Array(count * 3)
  const seed = new Float32Array(count)
  const scale = new Float32Array(count)
  const c = new THREE.Color()
  for (let i = 0; i < count; i++) {
    const { p, col, s } = pick(i)
    p.toArray(pos, i * 3)
    scatterPoint().toArray(scatter, i * 3)
    c.set(col).toArray(color, i * 3)
    seed[i] = Math.random()
    scale[i] = s
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3))
  g.setAttribute('aColor', new THREE.BufferAttribute(color, 3))
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
  g.setAttribute('aScale', new THREE.BufferAttribute(scale, 1))
  return g
}

// The tree body (green star dust) plus a spiral garland of warm lights.
export default function TreeParticles({ count, lights, accent, mixRef, energyRef }) {
  const body = useMemo(() => {
    const geometry = buildGeometry(count, () => {
      const t = Math.pow(Math.random(), 0.8)
      const sparkle = Math.random() < 0.06
      return {
        p: treePoint(t),
        col: sparkle ? '#fff4d6' : GREENS[(Math.random() * GREENS.length) | 0],
        s: sparkle ? rand(1.4, 2.2) : rand(0.5, 1.1),
      }
    })
    return { geometry, material: createGlowMaterial({ size: 1.6, twinkle: 0.6 }) }
  }, [count])

  const garland = useMemo(() => {
    const warm = new THREE.Color('#ffe2a8')
    const geometry = buildGeometry(lights, (i) => ({
      p: spiralPoint(i, lights),
      col: i % 4 === 0 ? accent : warm,
      s: rand(1.6, 2.6),
    }))
    return { geometry, material: createGlowMaterial({ size: 2.2, twinkle: 1 }) }
  }, [lights, accent])

  useEffect(() => () => {
    body.geometry.dispose()
    body.material.dispose()
  }, [body])
  useEffect(() => () => {
    garland.geometry.dispose()
    garland.material.dispose()
  }, [garland])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    for (const m of [body.material, garland.material]) {
      m.uniforms.uTime.value = t
      m.uniforms.uMix.value = mixRef.current
    }
    // Garland lights pulse with the music; the body only a little.
    garland.material.uniforms.uPulse.value = energyRef.current
    body.material.uniforms.uPulse.value = energyRef.current * 0.25
  })

  return (
    <group>
      <points geometry={body.geometry} material={body.material} />
      <points geometry={garland.geometry} material={garland.material} />
    </group>
  )
}
