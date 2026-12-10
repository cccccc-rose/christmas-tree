// Coarse pointer = phone/tablet. Used to pick particle budgets and hint text.
export const isTouch =
  typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

export const isSmallScreen =
  typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 700

// Lower particle counts on phones so the tree stays smooth.
export const QUALITY = isTouch || isSmallScreen
  ? { treeParticles: 4200, lights: 260, snow: 700, dpr: [1, 1.6] }
  : { treeParticles: 9000, lights: 420, snow: 1600, dpr: [1, 2] }
