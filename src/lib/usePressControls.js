import { useMemo, useRef } from 'react'

// Pointer rules shared by mouse, trackpad and touch:
// - press and hold still (~0.35s) → stars burst out while held
// - double click / double tap → switch mode permanently
// Dragging (rotate) and pinching (zoom) are left to OrbitControls.
export function usePressControls({ onHoldStart, onHoldEnd, onDoubleTap }) {
  const state = useRef({ pointers: new Map(), timer: 0, holding: false, lastTap: 0, lastPos: null })
  const cb = useRef({})
  cb.current = { onHoldStart, onHoldEnd, onDoubleTap }

  return useMemo(() => {
    const s = state.current
    const cancelTimer = () => clearTimeout(s.timer)
    const endHold = () => {
      if (s.holding) {
        s.holding = false
        cb.current.onHoldEnd()
      }
    }
    return {
      down(e) {
        s.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
        cancelTimer()
        if (s.pointers.size > 1) return endHold() // pinch, not a hold
        s.timer = setTimeout(() => {
          s.holding = true
          cb.current.onHoldStart()
        }, 350)
        const now = performance.now()
        const near = s.lastPos && Math.hypot(e.clientX - s.lastPos.x, e.clientY - s.lastPos.y) < 30
        if (now - s.lastTap < 320 && near) {
          cancelTimer()
          s.lastTap = 0
          cb.current.onDoubleTap()
        } else {
          s.lastTap = now
          s.lastPos = { x: e.clientX, y: e.clientY }
        }
      },
      move(e) {
        const p = s.pointers.get(e.pointerId)
        if (p && !s.holding && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) {
          cancelTimer()
          s.lastTap = 0
        }
      },
      up(e) {
        s.pointers.delete(e.pointerId)
        cancelTimer()
        endHold()
      },
    }
  }, [])
}
