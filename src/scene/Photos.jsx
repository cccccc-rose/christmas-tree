import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { radiusAt, TREE_BASE_Y, TREE_HEIGHT } from './treeShape'

function PhotoCard({ url, index, total, mixRef, onOpen }) {
  const ref = useRef()
  const [texture, setTexture] = useState(null)

  useEffect(() => {
    const tex = new THREE.TextureLoader().load(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace
      setTexture(t)
    })
    return () => tex.dispose()
  }, [url])

  const aspect = texture ? texture.image.width / texture.image.height : 1
  const w = aspect >= 1 ? 1 : aspect
  const h = aspect >= 1 ? 1 / aspect : 1

  // Tree mode: a spiral of photos hung on the branches.
  // Float mode: photos fan out into a big ring around the viewer.
  const { tree, scatter, seed } = useMemo(() => {
    const t = 0.18 + (index / Math.max(total, 1)) * 0.6
    const angle = index * 2.4
    const r = radiusAt(t) + 0.35
    const ringAngle = (index / Math.max(total, 1)) * Math.PI * 2
    return {
      tree: new THREE.Vector3(Math.cos(angle) * r, TREE_BASE_Y + t * TREE_HEIGHT, Math.sin(angle) * r),
      scatter: new THREE.Vector3(Math.cos(ringAngle) * 6.5, Math.sin(index * 1.7) * 1.8 + 0.5, Math.sin(ringAngle) * 6.5),
      seed: Math.random(),
    }
  }, [index, total])

  useFrame(({ clock, camera }) => {
    const m = THREE.MathUtils.smoothstep(mixRef.current, 0, 1)
    const g = ref.current
    g.position.lerpVectors(tree, scatter, m)
    g.position.y += Math.sin(clock.elapsedTime * 0.8 + seed * 10) * (0.05 + m * 0.15)
    // Face outward from the trunk on the tree; face the camera when floating.
    if (m > 0.5) g.lookAt(camera.position)
    else g.lookAt(g.position.x * 2, g.position.y, g.position.z * 2)
    g.scale.setScalar(THREE.MathUtils.lerp(0.75, 2.2, m))
  })

  if (!texture) return null
  return (
    <group ref={ref}>
      <mesh
        onClick={(e) => {
          e.stopPropagation()
          onOpen(url)
        }}
      >
        <planeGeometry args={[w + 0.12, h + 0.12]} />
        <meshBasicMaterial color="#f3e6c8" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0, 0.005]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={texture} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

export default function Photos({ photos, mixRef, onOpen }) {
  return photos.map((p, i) => (
    <PhotoCard key={p.id} url={p.url} index={i} total={photos.length} mixRef={mixRef} onOpen={onOpen} />
  ))
}
