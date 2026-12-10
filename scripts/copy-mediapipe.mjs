// Copies MediaPipe's wasm runtime into public/ so gesture control works offline.
import { cpSync, existsSync, mkdirSync } from 'node:fs'

const src = 'node_modules/@mediapipe/tasks-vision/wasm'
const dest = 'public/mediapipe/wasm'
if (!existsSync(`${dest}/vision_wasm_internal.wasm`)) {
  mkdirSync(dest, { recursive: true })
  cpSync(src, dest, { recursive: true })
  console.log('[mediapipe] wasm copied to', dest)
}
if (!existsSync('public/mediapipe/hand_landmarker.task')) {
  console.warn('[mediapipe] public/mediapipe/hand_landmarker.task missing — gesture control will not load')
}
