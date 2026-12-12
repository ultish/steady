import { useMemo, useState } from 'react'
import { cx } from '../lib/cx.ts'
import { partById, partsFor } from './clips.ts'
import { Figure } from './Figure.tsx'
import { viewBoxFor } from './frame.ts'
import { lerpPose, lockNeck } from './kinematics.ts'
import type { AnimPart, Pose } from './types.ts'
import { usePhaseClock, type Speed } from './useClock.ts'

type Props = {
  exerciseId: string
  partId?: string
  onPart?: (id: string) => void
  compact?: boolean
}

const SPEEDS: { id: Speed; label: string }[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'slow', label: 'Slow' },
  { id: 'paused', label: 'Pause' },
]

export function ExerciseAnimation({ exerciseId, partId, onPart, compact = false }: Props) {
  const [speed, setSpeed] = useState<Speed>(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'paused' : 'normal',
  )
  const [chosen, setChosen] = useState(partId ?? '')
  const activeId = partId ?? chosen
  const part = partById(exerciseId, activeId)
  const parts = partsFor(exerciseId)
  const resetKey = `${exerciseId}:${part?.id ?? 'none'}`
  const snap = usePhaseClock(part?.phases ?? [], speed, resetKey)
  const box = useMemo(() => (part ? viewBoxFor(part) : '0 0 400 300'), [part])

  if (!part) {
    return <p className="text-sm text-muted">This movement has no animation yet.</p>
  }

  const phase = part.phases[snap.index] ?? part.phases[0]
  const from = part.from[snap.index] ?? part.from[0]
  const to = part.to[snap.index] ?? part.to[0]
  const pose = from && to ? lockNeck(lerpPose(from, to, snap.t)) : null
  const remaining = phase ? phase.seconds * (1 - snap.t) : 0
  const phaseLabel = phase ? `${phase.label}${phase.hint ? ` ${phase.hint}` : ''}` : ''

  return (
    <div data-testid="exercise-animation" data-exercise={exerciseId} data-part={part.id}>
      <Stage
        box={box}
        pose={pose}
        part={part}
        phaseLabel={phaseLabel}
        remaining={remaining}
        progress={snap.t}
        seconds={snap.seconds}
        speed={speed}
        compact={compact}
      />
      {parts.length > 1 ? (
        <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Movement part">
          {parts.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === part.id}
              onClick={() => {
                setChosen(item.id)
                onPart?.(item.id)
              }}
              className={cx(
                'min-h-10 rounded-full border px-3 py-1.5 text-sm',
                item.id === part.id ? 'border-accent bg-accent text-accent-ink' : 'border-line bg-card text-ink',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
      <div className={cx('mt-3 flex gap-1 rounded-full bg-paper-2 p-1', compact && 'mt-2')} role="group" aria-label="Animation speed">
        {SPEEDS.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={speed === option.id}
            onClick={() => setSpeed(option.id)}
            className={cx(
              'min-h-11 flex-1 rounded-full text-sm font-medium',
              speed === option.id ? 'bg-card text-ink shadow-sm' : 'text-muted',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
      {speed === 'slow' ? (
        <p className="mt-2 text-center text-sm text-muted">Slow motion. The labels still name the real training tempo.</p>
      ) : null}
      {speed === 'paused' ? (
        <p className="mt-2 text-center text-sm text-muted">Paused. Choose Normal or Slow to play the loop.</p>
      ) : null}
    </div>
  )
}

function Stage({
  box,
  pose,
  part,
  phaseLabel,
  remaining,
  progress,
  seconds,
  speed,
  compact,
}: {
  box: string
  pose: Pose | null
  part: AnimPart
  phaseLabel: string
  remaining: number
  progress: number
  seconds: number
  speed: Speed
  compact: boolean
}) {
  return (
    <div className="overflow-hidden rounded-[28px] border border-line bg-card shadow-[var(--shadow)]">
      <div className={cx('relative bg-paper-2', compact ? 'h-52' : 'h-72 sm:h-80')}>
        <svg viewBox={box} className="h-full w-full" role="img" aria-label={part.caption || part.label}>
          {pose ? (
            <Figure
              pose={pose}
              gear={part.gear}
              plants={part.plants}
              gaze={part.gaze}
              sway={speed === 'paused' ? 0 : part.sway}
              seconds={seconds}
            />
          ) : null}
        </svg>
      </div>
      <div className="space-y-3 px-3 py-3 sm:px-4">
        {!compact && part.caption ? <p className="text-sm leading-snug text-muted">{part.caption}</p> : null}
        <div className="flex items-end justify-between gap-3">
          <p className="font-serif text-2xl leading-none tracking-tight" data-testid="phase-label" aria-live="polite">
            {phaseLabel}
          </p>
          <p className="tabular-nums text-sm text-muted" aria-hidden="true">
            {remaining.toFixed(1)}s
          </p>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-paper-2" aria-hidden="true">
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: `${Math.max(4, (1 - progress) * 100)}%` }}
          />
        </div>
        <ol className="flex flex-wrap gap-1.5">
          {part.phases.map((item) => {
            const text = `${item.label}${item.hint ? ` ${item.hint}` : ''}`
            const on = phaseLabel === text
            return (
              <li
                key={item.key}
                className={cx(
                  'rounded-full px-2.5 py-1 text-xs font-medium',
                  on ? 'bg-ink text-paper' : 'bg-paper-2 text-muted',
                )}
              >
                {text}
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
