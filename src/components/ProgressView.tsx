import { useMemo, useState } from 'react'
import { EXERCISES, SESSIONS, exerciseById, variationLabel } from '../data/routine.ts'
import { formatShort, localISO } from '../lib/dates.ts'
import { sanitizePersisted, trainingStreak } from '../lib/storage.ts'
import { useStore } from '../state/useStore.ts'
import type { Persisted, WorkoutLog } from '../types.ts'

export function ProgressView() {
  const store = useStore()
  const [exerciseId, setExerciseId] = useState(EXERCISES[0]?.id ?? '')
  const [pending, setPending] = useState<Persisted | null>(null)
  const [message, setMessage] = useState('')
  const streak = trainingStreak(store.logs, store.settings)
  const finished = store.logs.filter((log) => log.finishedAt && (log.session === 'A' || log.session === 'B'))
  const exercise = exerciseById(exerciseId)
  const series = useMemo(() => buildSeries(store.logs, exerciseId), [store.logs, exerciseId])
  const maxReps = Math.max(1, ...series.map((row) => row.reps))

  const onFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const parsed = sanitizePersisted(JSON.parse(await file.text()))
      if (!parsed) {
        setMessage('That file is not a Steady backup.')
        setPending(null)
        return
      }
      setPending(parsed)
      setMessage('')
    } catch {
      setMessage('Could not read that file.')
      setPending(null)
    }
  }

  return (
    <div className="space-y-6" data-testid="progress-view">
      <div>
        <p className="text-sm text-muted">On this device</p>
        <h1 className="font-serif text-4xl tracking-tight">Progress</h1>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <article className="rounded-[28px] border border-line bg-card p-4">
          <p className="text-xs font-medium tracking-wide text-muted uppercase">Streak</p>
          <p className="font-serif text-5xl tracking-tight">{streak}</p>
          <p className="text-sm text-muted">{streak === 1 ? 'session' : 'sessions'}</p>
        </article>
        <article className="rounded-[28px] border border-line bg-card p-4">
          <p className="text-xs font-medium tracking-wide text-muted uppercase">Logged</p>
          <p className="font-serif text-5xl tracking-tight">{finished.length}</p>
          <p className="text-sm text-muted">workouts</p>
        </article>
      </div>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl tracking-tight">By exercise</h2>
        <label className="block text-sm">
          <span className="sr-only">Exercise</span>
          <select
            value={exerciseId}
            onChange={(event) => setExerciseId(event.target.value)}
            className="w-full rounded-2xl border border-line bg-card px-3 py-3"
          >
            {EXERCISES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {series.length === 0 ? (
          <p className="text-sm text-muted">Log this exercise in a workout and the reps will collect here.</p>
        ) : (
          <div className="rounded-[28px] border border-line bg-card p-4">
            <div className="flex h-36 items-end gap-2">
              {series.map((row) => (
                <div key={`${row.date}-${row.reps}`} className="flex h-full min-w-0 flex-1 flex-col justify-end">
                  <span className="text-center text-[11px] tabular-nums text-muted">{row.reps}</span>
                  <div
                    className="w-full rounded-t-lg bg-accent"
                    style={{ height: `${Math.max(18, (row.reps / maxReps) * 78)}%` }}
                    title={`${row.date} ${row.variation}`}
                  />
                </div>
              ))}
            </div>
            <ul className="mt-3 space-y-1 text-sm text-muted">
              {series.slice().reverse().map((row) => (
                <li key={`${row.date}-${row.variation}`}>
                  {formatShort(row.date)} · {row.reps}
                  {exercise?.log === 'seconds' ? 's' : ' reps'} · {exercise ? variationLabel(exercise, row.variation) : row.variation}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl tracking-tight">History</h2>
        {store.logs.length === 0 ? (
          <p className="text-sm text-muted">No sessions yet. Finish a workout and it will land here.</p>
        ) : (
          <ul className="space-y-2">
            {[...store.logs].reverse().map((log) => {
              const logged = log.sets.filter((set) => set.done).length
              return (
                <li key={log.id} className="rounded-3xl border border-line bg-card px-4 py-3">
                  <p className="font-medium">
                    {formatShort(log.date)} · {SESSIONS[log.session].title}
                    {log.partial ? ' · partial' : ''}
                  </p>
                  <p className="text-sm text-muted">{logged} sets logged</p>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl tracking-tight">Backup</h2>
        <p className="text-sm text-muted">Logs stay in this browser. Export a JSON file before you clear site data.</p>
        <button
          type="button"
          className="inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-accent font-medium text-accent-ink"
          onClick={() => download(store)}
        >
          Export JSON
        </button>
        <label className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-2xl border border-line bg-card font-medium">
          Import JSON
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => {
              void onFile(event.target.files?.[0])
              event.target.value = ''
            }}
          />
        </label>
        {message ? <p className="text-sm text-warn">{message}</p> : null}
        {pending ? (
          <div className="rounded-3xl border border-line bg-card p-4">
            <p>
              This file has {pending.logs.length} workouts. Replace the log on this device?
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                className="min-h-11 rounded-2xl bg-ink font-medium text-paper"
                onClick={() => {
                  store.importBackup(pending)
                  setPending(null)
                  setMessage('Backup imported.')
                }}
              >
                Replace
              </button>
              <button type="button" className="min-h-11 rounded-2xl border border-line" onClick={() => setPending(null)}>
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  )
}

function buildSeries(logs: WorkoutLog[], exerciseId: string) {
  const rows: { date: string; reps: number; variation: string }[] = []
  for (const log of [...logs].sort((a, b) => a.date.localeCompare(b.date))) {
    const sets = log.sets.filter((set) => set.exerciseId === exerciseId && set.done && !set.skipped && set.reps != null)
    if (sets.length === 0) continue
    const best = sets.reduce((top, set) => ((set.reps ?? 0) > (top.reps ?? 0) ? set : top))
    rows.push({ date: log.date, reps: best.reps ?? 0, variation: best.variation })
  }
  return rows.slice(-12)
}

function download(store: { settings: Persisted['settings']; logs: Persisted['logs']; active: Persisted['active'] }) {
  const payload = {
    version: 1 as const,
    exportedAt: new Date().toISOString(),
    settings: store.settings,
    logs: store.logs,
    active: store.active,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `steady-${localISO()}.json`
  link.click()
  URL.revokeObjectURL(url)
}
