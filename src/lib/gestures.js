// Camera hand tracking with MediaPipe (loaded only when the user turns it on).
// Open palm → stars float, fist → back to the tree, hand left/right → spin the tree.

const TIPS = [8, 12, 16, 20]
const PIPS = [6, 10, 14, 18]

function countExtended(lm) {
  const wrist = lm[0]
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  let n = 0
  TIPS.forEach((tip, i) => {
    if (dist(lm[tip], wrist) > dist(lm[PIPS[i]], wrist) * 1.15) n++
  })
  return n
}

export async function startGestures(video, onUpdate) {
  const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision')
  const base = new URL('mediapipe/', document.baseURI).href
  const fileset = await FilesetResolver.forVisionTasks(base + 'wasm')
  const landmarker = await HandLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: base + 'hand_landmarker.task', delegate: 'GPU' },
    runningMode: 'VIDEO',
    numHands: 1,
  })

  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
    audio: false,
  })
  video.srcObject = stream
  await video.play()

  let raf = 0
  let last = -1
  let stopped = false
  const loop = () => {
    if (stopped) return
    if (video.readyState >= 2 && video.currentTime !== last) {
      last = video.currentTime
      const res = landmarker.detectForVideo(video, performance.now())
      const lm = res.landmarks?.[0]
      if (lm) {
        const fingers = countExtended(lm)
        // Video is mirrored on screen, so flip x to match what the user sees.
        const x = 1 - lm[9].x
        onUpdate({ hand: true, fingers, pose: fingers >= 4 ? 'open' : fingers <= 1 ? 'fist' : 'other', x })
      } else {
        onUpdate({ hand: false })
      }
    }
    raf = requestAnimationFrame(loop)
  }
  loop()

  return () => {
    stopped = true
    cancelAnimationFrame(raf)
    stream.getTracks().forEach((t) => t.stop())
    landmarker.close()
  }
}
