import { useEffect, useRef, useState } from 'react'
import type { PhaseDef } from './types.ts'

export type Speed = 'normal' | 'slow' | 'paused'

export function usePhaseClock(phases: PhaseDef[], speed: Speed, resetKey: string) {
  const [snap, setSnap] = useState({ index: 0, t: 0, seconds: 0 })
  const speedRef = useRef(speed)
  const phasesRef = useRef(phases)

  useEffect(() => {
    speedRef.current = speed
    phasesRef.current = phases
  }, [speed, phases])

  useEffect(() => {
    let frame = 0
    let last = performance.now()
    let index = 0
    let t = 0
    let seconds = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const current = phasesRef.current
      const rate = speedRef.current === 'paused' ? 0 : speedRef.current === 'slow' ? 0.42 : 1
      if (rate === 0) {
        frame = requestAnimationFrame(tick)
        return
      }
      if (current.length > 0) {
        seconds += dt * rate
        const duration = current[index]?.seconds || 1
        t += (dt * rate) / duration
        while (t >= 1 && current.length > 0) {
          t -= 1
          index = (index + 1) % current.length
        }
      }
      setSnap({ index, t, seconds })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [resetKey])

  return snap
}
