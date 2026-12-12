import { useEffect, useMemo } from 'react'
import { exerciseById, EXERCISES } from '../data/routine.ts'
import { CLIP_IDS, partById, partsFor, poseAtCycle } from './clips.ts'
import { Figure } from './Figure.tsx'
import { viewBoxFor } from './frame.ts'
import type { AnimPart } from './types.ts'

const STEPS = [0, 0.2, 0.4, 0.6, 0.8, 1]

function Film({ part }: { part: AnimPart }) {
  const box = useMemo(() => viewBoxFor(part), [part])
  return (
    <section data-testid="filmstrip" data-part={part.id} className="mb-8">
      <h2 className="mb-2 font-serif text-2xl tracking-tight">{part.label}</h2>
      <div className="flex gap-3 overflow-x-auto">
        {STEPS.map((fraction) => {
          const pose = poseAtCycle(part, fraction)
          return (
            <figure key={fraction} className="shrink-0" data-fraction={fraction}>
              <svg viewBox={box} className="h-56 w-72 rounded-2xl bg-paper-2" role="img" aria-label={`${part.label} ${Math.round(fraction * 100)}%`}>
                <Figure pose={pose} gear={part.gear} plants={part.plants} gaze={part.gaze} sway={0} seconds={0} />
              </svg>
              <figcaption className="mt-1 text-center text-sm text-muted">{Math.round(fraction * 100)}%</figcaption>
            </figure>
          )
        })}
      </div>
    </section>
  )
}

export function AuditFilm({ which }: { which: string }) {
  useEffect(() => {
    const theme = new URLSearchParams(window.location.search).get('theme') ?? 'dark'
    document.documentElement.classList.toggle('dark', theme !== 'light')
  }, [])

  const ids = which === 'all' ? CLIP_IDS : [which]
  return (
    <div className="min-h-screen bg-paper px-4 py-6 text-ink" data-testid="audit-film">
      {ids.map((id) => {
        const exercise = exerciseById(id)
        const partId = new URLSearchParams(window.location.search).get('part') ?? ''
        const parts = partId ? [partById(id, partId)].filter((part) => part != null) : partsFor(id)
        return (
          <div key={id} data-exercise={id} className="mb-10">
            <p className="text-sm text-muted">{exercise?.session === 'warmup' ? 'Warm-up' : exercise?.session === 'A' ? 'Session A' : 'Session B'}</p>
            <h1 className="mb-4 font-serif text-4xl tracking-tight">{exercise?.name ?? id}</h1>
            {parts.map((part) => (
              <Film key={part.id} part={part} />
            ))}
          </div>
        )
      })}
      <p className="sr-only">{EXERCISES.length} exercises</p>
    </div>
  )
}
