import { useMemo, useRef, useLayoutEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { treePoint, scatterPoint, rand, TREE_BASE_Y, TREE_HEIGHT } from './treeShape'

const BALL_COLORS = ['#d8344f', '#ffd27a', '#e8ecf5', '#2f6fd8', '#b02a3f']
const tmp = new THREE.Object3D()
const v = new THREE.Vector3()

const ease = (m, seed) => THREE.MathUtils.smoothstep(THREE.MathUtils.clamp(m * 1.35 - seed * 0.35, 0, 1), 0, 1)

// Shiny baubles hung on the outer shell of the tree.
export function Ornaments({ count, accent, mixRef }) {
  const ref = useRef()
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        tree: treePoint(rand(0.05, 0.9), 1.02),
        scatter: scatterPoint(10),
        size: rand(0.13, 0.24),
        seed: Math.random(),
        color: i % 5 === 0 ? accent : BALL_COLORS[i % BALL_COLORS.length],
      })),
    [count, accent],
  )

  useLayoutEffect(() => {
    const c = new THREE.Color()
    items.forEach((it, i) => ref.current.setColorAt(i, c.set(it.color)))
    ref.current.instanceColor.needsUpdate = true
  }, [items])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    items.forEach((it, i) => {
      const m = ease(mixRef.current, it.seed)
      v.lerpVectors(it.tree, it.scatter, m)
      v.y += Math.sin(t * 0.8 + it.seed * 20) * 0.25 * m
      tmp.position.copy(v)
      tmp.rotation.set(0, t * 0.3 + it.seed * 6, 0)
      tmp.scale.setScalar(it.size * (1 + m * 0.6))
      tmp.updateMatrix()
      ref.current.setMatrixAt(i, tmp.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })

  if (!count) return null
  return (
    <instancedMesh ref={ref} args={[null, null, count]} key={count}>
      <sphereGeometry args={[1, 24, 16]} />
      <meshStandardMaterial metalness={0.85} roughness={0.18} envMapIntensity={1.4} />
    </instancedMesh>
  )
}

// Two gift box styles: A = tall box with ribbon cross, B = wide flat box.
const GIFT_STYLES = {
  A: { size: [0.7, 0.7, 0.7], colors: ['#c62f45', '#1f7a4c', '#e8ecf5'], ribbon: '#ffd27a' },
  B: { size: [0.95, 0.45, 0.75], colors: ['#2f6fd8', '#ffd27a', '#7a2fd8'], ribbon: '#fff4d6' },
}

function Gift({ style, color, tree, scatter, seed, scale, mixRef }) {
  const ref = useRef()
  const [w, h, d] = style.size
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const m = ease(mixRef.current, seed)
    ref.current.position.lerpVectors(tree, scatter, m)
    ref.current.position.y += Math.sin(t + seed * 10) * 0.3 * m
    ref.current.rotation.set(m * Math.sin(t * 0.5 + seed) * 0.8, seed * 6 + m * t * 0.4, m * 0.4)
  })
  return (
    <group ref={ref} scale={scale}>
      <mesh>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.15} />
      </mesh>
      <mesh>
        <boxGeometry args={[w * 0.16, h * 1.02, d * 1.02]} />
        <meshStandardMaterial color={style.ribbon} metalness={0.7} roughness={0.25} />
      </mesh>
      <mesh>
        <boxGeometry args={[w * 1.02, h * 1.02, d * 0.16]} />
        <meshStandardMaterial color={style.ribbon} metalness={0.7} roughness={0.25} />
      </mesh>
      <mesh position={[0, h / 2 + 0.08, 0]} rotation={[Math.PI / 2, 0, Math.PI / 4]}>
        <torusGeometry args={[0.12, 0.04, 8, 20]} />
        <meshStandardMaterial color={style.ribbon} metalness={0.7} roughness={0.25} />
      </mesh>
    </group>
  )
}

// Gifts sit in a ring around the foot of the tree.
export function Gifts({ countA, countB, mixRef }) {
  const gifts = useMemo(() => {
    const list = [
      ...Array.from({ length: countA }, (_, i) => ['A', i]),
      ...Array.from({ length: countB }, (_, i) => ['B', i]),
    ]
    return list.map(([kind, i], n) => {
      const style = GIFT_STYLES[kind]
      const angle = (n / Math.max(list.length, 1)) * Math.PI * 2 + rand(-0.2, 0.2)
      const r = rand(2.2, 3.9)
      const scale = rand(0.75, 1.15)
      return {
        key: `${kind}${i}`,
        style,
        color: style.colors[i % style.colors.length],
        tree: new THREE.Vector3(Math.cos(angle) * r, TREE_BASE_Y + (style.size[1] * scale) / 2 - 0.15, Math.sin(angle) * r),
        scatter: scatterPoint(9),
        seed: Math.random(),
        scale,
      }
    })
  }, [countA, countB])
  return gifts.map((g) => <Gift {...g} key={g.key} mixRef={mixRef} />)
}

function starShape(outer = 0.62, inner = 0.26) {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  return s
}

// The glowing star on top. In float mode it drifts up and grows.
export function TopStar({ mixRef }) {
  const ref = useRef()
  const shape = useMemo(() => starShape(), [])
  const top = TREE_BASE_Y + TREE_HEIGHT + 0.35
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const m = mixRef.current
    ref.current.rotation.y = t * 0.8
    ref.current.position.y = THREE.MathUtils.lerp(top, 3.5, m) + Math.sin(t * 1.5) * 0.06
    ref.current.scale.setScalar(1 + m * 0.6 + Math.sin(t * 3) * 0.03)
  })
  return (
    <group ref={ref}>
      {/* Two crossed stars so it never looks like a thin bar when seen edge-on. */}
      {[0, Math.PI / 2].map((ry) => (
        <mesh key={ry} rotation={[0, ry, 0]}>
          <extrudeGeometry args={[shape, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }]} />
          <meshStandardMaterial color="#ffd27a" emissive="#ffb43a" emissiveIntensity={1.1} metalness={0.6} roughness={0.25} />
        </mesh>
      ))}
      <pointLight color="#ffcf7a" intensity={6} distance={9} decay={1.6} />
    </group>
  )
}
