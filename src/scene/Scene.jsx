import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import TreeParticles from './TreeParticles'
import { Ornaments, Gifts, TopStar } from './Decorations'
import Snow from './Snow'
import Photos from './Photos'
import { QUALITY, isTouch } from '../lib/device'

// Eases the shared "mix" value (0 = tree, 1 = floating stars) toward its target,
// and applies gesture-driven rotation to the whole tree.
function Driver({ targetRef, mixRef, spinRef, groupRef }) {
  useFrame((_, delta) => {
    const k = 1 - Math.exp(-delta * 2.2)
    mixRef.current += (targetRef.current - mixRef.current) * k
    if (groupRef.current && spinRef.current) {
      groupRef.current.rotation.y += spinRef.current * delta
    }
  })
  return null
}

export default function Scene({ settings, photos, targetRef, mixRef, spinRef, energyRef, onOpenPhoto, onCanvasPointer }) {
  const groupRef = useRef()
  return (
    <Canvas
      dpr={QUALITY.dpr}
      camera={{ position: [0, 1.6, isTouch ? 21 : 17], fov: 45, near: 0.1, far: 100 }}
      gl={{ antialias: !isTouch, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping }}
      onPointerDown={onCanvasPointer.down}
      onPointerMove={onCanvasPointer.move}
      onPointerUp={onCanvasPointer.up}
      onPointerLeave={onCanvasPointer.up}
      onPointerCancel={onCanvasPointer.up}
    >
      <color attach="background" args={['#070b18']} />
      <fog attach="fog" args={['#070b18', 18, 42]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[5, 8, 6]} intensity={1.2} color="#ffe6c4" />
      <pointLight position={[-6, -2, 4]} intensity={8} distance={20} color="#5a7dff" />

      {/* Local, network-free reflections for the shiny baubles. */}
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2} color="#ffd9a0" position={[0, 5, -6]} scale={[10, 4, 1]} />
        <Lightformer intensity={1.2} color="#8fb4ff" position={[-6, 1, 3]} scale={[4, 8, 1]} />
        <Lightformer intensity={1} color="#ff9ec7" position={[6, -1, 3]} scale={[4, 6, 1]} />
      </Environment>

      <Driver targetRef={targetRef} mixRef={mixRef} spinRef={spinRef} groupRef={groupRef} />

      <group ref={groupRef}>
        <TreeParticles count={QUALITY.treeParticles} lights={QUALITY.lights} accent={settings.accent} mixRef={mixRef} energyRef={energyRef} />
        <Ornaments count={settings.ornaments} accent={settings.accent} mixRef={mixRef} />
        <Gifts countA={settings.giftsA} countB={settings.giftsB} mixRef={mixRef} />
        <TopStar mixRef={mixRef} />
        <Photos photos={photos} mixRef={mixRef} onOpen={onOpenPhoto} />
      </group>
      {settings.snow && <Snow count={QUALITY.snow} />}

      <OrbitControls
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={isTouch ? 0.7 : 0.5}
        minDistance={7}
        maxDistance={30}
        minPolarAngle={Math.PI * 0.2}
        maxPolarAngle={Math.PI * 0.62}
        autoRotate={settings.autoRotate}
        autoRotateSpeed={0.6}
        target={[0, 1.1, 0]}
      />

      <EffectComposer multisampling={0} enableNormalPass={false}>
        <Bloom intensity={isTouch ? 0.9 : 1.15} luminanceThreshold={0.25} luminanceSmoothing={0.4} mipmapBlur radius={0.7} />
        <Vignette offset={0.25} darkness={0.75} />
      </EffectComposer>
    </Canvas>
  )
}
