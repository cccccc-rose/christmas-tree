import * as THREE from 'three'

export const TREE_HEIGHT = 9
export const TREE_BASE_Y = -4.2
export const TREE_RADIUS = 3.6

const rand = (a, b) => a + Math.random() * (b - a)

// Radius of the cone at height t (0 = bottom, 1 = top), with gentle "tiers".
export function radiusAt(t) {
  const tier = 0.12 * Math.abs(Math.sin(t * Math.PI * 5))
  return TREE_RADIUS * (1 - t) * (0.88 + tier)
}

// A point on/inside the tree cone. `surface` near 1 keeps it on the outer shell.
export function treePoint(t = Math.random(), surface = rand(0.75, 1)) {
  const angle = Math.random() * Math.PI * 2
  const r = radiusAt(t) * surface
  return new THREE.Vector3(Math.cos(angle) * r, TREE_BASE_Y + t * TREE_HEIGHT, Math.sin(angle) * r)
}

// A random point inside a big sphere, used for "星光漂浮" scatter mode.
export function scatterPoint(radius = 11) {
  const v = new THREE.Vector3().randomDirection().multiplyScalar(Math.cbrt(Math.random()) * radius)
  v.y *= 0.7
  return v
}

// Points along a spiral garland wrapping the tree.
export function spiralPoint(i, count, turns = 7) {
  const t = 0.02 + (i / count) * 0.93
  const angle = t * turns * Math.PI * 2
  const r = radiusAt(t) * 1.04
  return new THREE.Vector3(Math.cos(angle) * r, TREE_BASE_Y + t * TREE_HEIGHT, Math.sin(angle) * r)
}

export { rand }
