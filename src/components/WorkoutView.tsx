import { useEffect, useState } from 'react'
import { SESSIONS, exerciseById, variationLabel } from '../data/routine.ts'
import { ExerciseAnimation } from '../figure/ExerciseAnimation.tsx'
import { cx } from '../lib/cx.ts'
import { useStore } from '../state/useStore.ts'
import type { Exercise, SetEntry } from '../types.ts'
import { SafetyBanner } from './SafetyBanner.tsx'
import { TempoPacer } from './TempoPacer.tsx'

export function WorkoutView({ onExit }: { onExit: () => void }) {
  const store = useStore()
  const [confirmEnd, setConfirmEnd] = useState(false)
  const active = store.active

  if (!active && store.recent) {
    const logged = store.recent.sets.filter((set) => set.done).length
    return <Summary logSets={logged} session={store.recent.session} partial={store.recent.partial} onDone={() => { store.clearRecent(); onExit() }} />
  }
  if (!active) {
    return (
      <div className="space-y-4">
        <p>No workout is running.</p>
        <button type="button" className={ghost} onClick={onExit}>
          Back to today
        </button>
      </div>
    )
  }

  const exercise = exerciseById(active.exerciseIds[active.cursor] ?? '')
  if (!exercise) {
    return (
      <button type="button" className={ghost} onClick={onExit}>
        Back to today
      </button>
    )
  }

  const sets = active.sets.filter((set) => set.exerciseId === exercise.id)
  const current = sets.find((set) => !set.done && !set.skipped)
  const doneCount = active.sets.filter((set) => set.done).length
  const place = active.cursor + 1

  return (
    <div className="space-y-4" data-testid="workout-runner">
      <div className="flex items-center justify-between gap-3">
        <button type="button" className="text-sm font-medium text-muted" onClick={() => setConfirmEnd(true)}>
          End
        </button>
        <p className="text-sm text-muted">
          {SESSIONS[active.session].title} · {place}/{active.exerciseIds.length}
        </p>
        <p className="text-sm tabular-nums text-muted">{doneCount} sets</p>
      </div>
      {confirmEnd ? (
        <div className="rounded-3xl border border-line bg-card p-4">
          <p className="font-medium">End this workout?</p>
          <div className="mt-3 grid gap-2">
            <button
              type="button"
              className={primary}
              onClick={() => {
                store.endWorkout('save')
                setConfirmEnd(false)
              }}
            >
              Save progress
            </button>
            <button
              type="button"
              className={ghost}
              onClick={() => {
                store.endWorkout('discard')
                setConfirmEnd(false)
                onExit()
              }}
            >
              Discard
            </button>
            <button type="button" className="min-h-11 text-sm text-muted" onClick={() => setConfirmEnd(false)}>
              Keep going
            </button>
          </div>
        </div>
      ) : null}
      <SafetyBanner compact />
      <div>
        <p className="text-sm text-muted">{exercise.prescription}</p>
        <h1 className="font-serif text-4xl tracking-tight">{exercise.name}</h1>
        <p className="mt-1 text-sm text-muted">{exercise.helper}</p>
      </div>
      <p className="rounded-2xl bg-warn-bg px-3 py-2 text-sm leading-snug text-warn">{exercise.neck}</p>
      <ExerciseAnimation exerciseId={exercise.id} compact />
      <ol className="flex gap-2" aria-label="Sets">
        {sets.map((set) => (
          <li
            key={set.setIndex}
            className={cx(
              'flex size-9 items-center justify-center rounded-full text-sm font-medium',
              set.done ? 'bg-good text-paper' : set.skipped ? 'bg-paper-2 text-muted line-through' : 'border border-line bg-card',
            )}
          >
            {set.setIndex + 1}
          </li>
        ))}
      </ol>
      {sets.some((set) => set.done) ? (
        <ul className="space-y-1 text-sm text-muted">
          {sets.filter((set) => set.done).map((set) => (
            <li key={set.setIndex}>
              Set {set.setIndex + 1}: {set.reps}
              {exercise.log === 'seconds' ? 's' : ' reps'} · {variationLabel(exercise, set.variation)}
              {set.notes ? ` · ${set.notes}` : ''}
            </li>
          ))}
        </ul>
      ) : null}
      {active.restEndsAt ? (
        <RestTimer
          endsAt={active.restEndsAt}
          nextLabel={current ? `Set ${current.setIndex + 1}` : nextName(active.exerciseIds, active.cursor)}
          onAdd={() => store.addRest(15_000)}
          onDone={store.releaseRest}
          onSkip={store.releaseRest}
        />
      ) : current ? (
        <SetLogger
          key={`${exercise.id}-${current.setIndex}`}
          exercise={exercise}
          set={current}
          onLog={(entry) => store.logSet(exercise.id, current.setIndex, entry, exercise.restSec)}
        />
      ) : (
        <button type="button" className={primary} onClick={store.releaseRest}>
          Continue
        </button>
      )}
      {store.settings.tempoPacer && !active.restEndsAt ? <TempoPacer /> : null}
      <div className="flex items-center justify-between gap-3 pt-2">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={store.settings.tempoPacer}
            onChange={(event) => store.updateSettings({ tempoPacer: event.target.checked })}
            className="size-4 accent-[var(--accent)]"
          />
          Tempo pacer
        </label>
        <button type="button" className="text-sm text-muted" onClick={() => store.skipExercise(exercise.id)}>
          Skip exercise
        </button>
      </div>
    </div>
  )
}

function nextName(ids: string[], cursor: number): string {
  const next = exerciseById(ids[cursor + 1] ?? '')
  return next ? next.name : 'Finish'
}

function SetLogger({
  exercise,
  set,
  onLog,
}: {
  exercise: Exercise
  set: SetEntry
  onLog: (entry: { reps: number; variation: string; notes: string }) => void
}) {
  const step = exercise.log === 'seconds' ? 5 : 1
  const fallback = Math.round((exercise.min + exercise.max) / 2)
  const [reps, setReps] = useState(set.reps ?? fallback)
  const [variation, setVariation] = useState(set.variation || exercise.defaultVariation)
  const [notes, setNotes] = useState(set.notes)
  return (
    <form
      className="space-y-4 rounded-[28px] border border-line bg-card p-4"
      onSubmit={(event) => {
        event.preventDefault()
        onLog({ reps, variation, notes: notes.trim() })
      }}
    >
      <div className="flex items-end justify-between">
        <p className="font-medium">Set {set.setIndex + 1} of {exercise.sets}</p>
        <p className="text-sm text-muted">
          Target {exercise.min}–{exercise.max}
          {exercise.log === 'seconds' ? 's' : exercise.perSide ? ' / side' : ''}
        </p>
      </div>
      <div className="flex items-center justify-center gap-4">
        <button type="button" className={stepper} onClick={() => setReps((value) => Math.max(0, value - step))} aria-label="Decrease">
          −
        </button>
        <label className="text-center">
          <input
            inputMode="numeric"
            value={reps}
            onChange={(event) => setReps(Math.max(0, Number(event.target.value.replace(/\D/g, '')) || 0))}
            className="w-24 bg-transparent text-center font-serif text-5xl tracking-tight outline-none"
            aria-label={exercise.log === 'seconds' ? 'Seconds' : 'Reps'}
          />
          <span className="block text-xs text-muted">{exercise.log === 'seconds' ? 'seconds' : exercise.perSide ? 'reps each leg' : 'reps'}</span>
        </label>
        <button type="button" className={stepper} onClick={() => setReps((value) => Math.min(120, value + step))} aria-label="Increase">
          +
        </button>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {exercise.variations.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={variation === item.id}
            onClick={() => setVariation(item.id)}
            className={cx(
              'shrink-0 rounded-full border px-3 py-2 text-sm',
              variation === item.id ? 'border-ink bg-ink text-paper' : 'border-line',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      <label className="block text-sm">
        <span className="text-muted">Notes · joint or neck feel</span>
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={2}
          className="mt-1 w-full resize-none rounded-2xl border border-line bg-paper px-3 py-2 outline-none"
          placeholder="Optional"
        />
      </label>
      <button type="submit" className={primary} data-testid="log-set">
        Log set{storeRest(exercise.restSec)}
      </button>
    </form>
  )
}

function storeRest(seconds: number) {
  return seconds >= 60 ? ` · rest ${seconds}s` : ''
}

function RestTimer({
  endsAt,
  nextLabel,
  onAdd,
  onSkip,
  onDone,
}: {
  endsAt: number
  nextLabel: string
  onAdd: () => void
  onSkip: () => void
  onDone: () => void
}) {
  const [now, setNow] = useState(() => Date.now())
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000))
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(id)
  }, [])
  useEffect(() => {
    if (left > 0) return
    const buzz = window.setTimeout(onDone, 400)
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate([50, 40, 80])
    return () => window.clearTimeout(buzz)
  }, [left, onDone])
  const minutes = Math.floor(left / 60)
  const seconds = left % 60
  return (
    <div className="rounded-[28px] border border-line bg-ink px-4 py-5 text-paper" data-testid="rest-timer">
      <p className="text-sm text-paper/70">Rest · next {nextLabel}</p>
      <p className="mt-1 font-serif text-6xl tabular-nums tracking-tight">
        {minutes}:{String(seconds).padStart(2, '0')}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" className="min-h-12 rounded-2xl bg-paper/10 font-medium" onClick={onAdd}>
          +15s
        </button>
        <button type="button" className="min-h-12 rounded-2xl bg-paper font-medium text-ink" onClick={onSkip}>
          Skip
        </button>
      </div>
    </div>
  )
}

function Summary({
  session,
  partial,
  logSets,
  onDone,
}: {
  session: 'A' | 'B' | 'warmup'
  partial: boolean
  logSets: number
  onDone: () => void
}) {
  return (
    <div className="space-y-4" data-testid="workout-summary">
      <p className="text-sm text-muted">{partial ? 'Saved' : 'Complete'}</p>
      <h1 className="font-serif text-4xl tracking-tight">{SESSIONS[session].title}</h1>
      <p className="text-muted">
        {logSets} sets are in the log. If the neck or a joint felt sharp, that note is worth keeping.
      </p>
      <button type="button" className={primary} onClick={onDone}>
        Done
      </button>
    </div>
  )
}

const primary =
  'inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-accent px-4 font-medium text-accent-ink touch-manipulation'
const ghost =
  'inline-flex min-h-12 w-full items-center justify-center rounded-2xl border border-line bg-card px-4 font-medium touch-manipulation'
const stepper = 'inline-flex size-14 items-center justify-center rounded-2xl border border-line text-2xl touch-manipulation'
