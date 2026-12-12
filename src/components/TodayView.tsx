import { useState } from 'react'
import { EXERCISES, PROGRESSION, RECOVERY, SESSIONS, exercisesIn } from '../data/routine.ts'
import { DAY_LABELS, MONDAY_FIRST, addDays, formatLong, localISO, startOfWeek } from '../lib/dates.ts'
import { cx } from '../lib/cx.ts'
import { planForDate, sortedTrainingDays, weekLabel } from '../lib/schedule.ts'
import { finishedTrainingDates } from '../lib/storage.ts'
import { useStore } from '../state/useStore.ts'
import type { SessionId } from '../types.ts'
import { SafetyBanner } from './SafetyBanner.tsx'

const SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

type Pick = 'plan' | SessionId

export function TodayView({
  onStart,
  onOpen,
  onResume,
}: {
  onStart: (session: SessionId, withWarmup: boolean) => void
  onOpen: (exerciseId: string) => void
  onResume: () => void
}) {
  const store = useStore()
  const [today, setToday] = useState(() => new Date())
  const [pick, setPick] = useState<Pick>('plan')
  const [warmupFirst, setWarmupFirst] = useState(true)
  const [hint, setHint] = useState('')

  const plan = planForDate(today, store.settings.trainingDays, store.settings.cycleOffset)
  const chosen: SessionId | 'rest' = pick === 'plan' ? plan : pick
  const done = finishedTrainingDates(store.logs)
  const weekStart = startOfWeek(today)
  const days = sortedTrainingDays(store.settings.trainingDays)
  const dayNames = days.map((day) => DAY_LABELS[day]).join(', ')

  const refreshToday = () => setToday(new Date())

  const toggleDay = (day: number) => {
    const current = store.settings.trainingDays
    if (current.includes(day)) {
      if (current.length === 1) {
        setHint('Keep at least one training day.')
        return
      }
      store.setTrainingDays(current.filter((item) => item !== day))
      setHint('')
      return
    }
    if (current.length >= 3) {
      setHint('Unselect a day first. The plan uses three training days.')
      return
    }
    store.setTrainingDays([...current, day])
    setHint(current.length === 2 ? '' : 'Pick three days so the week can run A–B–A, then B–A–B.')
  }

  return (
    <div className="space-y-5" data-testid="today-view" onFocus={refreshToday}>
      <div>
        <p className="text-sm text-muted">{formatLong(today)}</p>
        <h1 className="font-serif text-4xl tracking-tight">Today</h1>
      </div>
      <SafetyBanner />
      <div className="grid grid-cols-7 gap-1.5" aria-label="This week">
        {Array.from({ length: 7 }, (_, index) => {
          const date = addDays(weekStart, index)
          const iso = localISO(date)
          const dayPlan = planForDate(date, store.settings.trainingDays, store.settings.cycleOffset)
          const trained = done.has(iso)
          const isToday = iso === localISO(today)
          return (
            <div
              key={iso}
              className={cx(
                'flex flex-col items-center rounded-2xl border px-1 py-2 text-center',
                isToday ? 'border-accent bg-card' : 'border-line bg-card/70',
              )}
            >
              <span className="text-[11px] font-medium text-muted">{SHORT[date.getDay()]}</span>
              <span className="font-serif text-lg leading-tight">{date.getDate()}</span>
              <span className={cx('text-xs font-semibold', trained ? 'text-good' : 'text-muted')}>
                {trained ? 'Done' : dayPlan === 'rest' ? '·' : dayPlan}
              </span>
            </div>
          )
        })}
      </div>

      {store.active ? (
        <div className="rounded-3xl border border-line bg-card p-4">
          <p className="text-sm text-muted">Workout in progress</p>
          <p className="font-serif text-2xl tracking-tight">{SESSIONS[store.active.session].title}</p>
          <button type="button" className={`${primary} mt-3`} onClick={onResume}>
            Resume
          </button>
        </div>
      ) : null}

      {chosen === 'rest' ? (
        <section className="rounded-[28px] border border-line bg-card p-5 shadow-[var(--shadow)]">
          <p className="text-xs font-medium tracking-wide text-muted uppercase">{weekLabel(today, store.settings.cycleOffset)}</p>
          <h2 className="mt-1 font-serif text-3xl tracking-tight">Active recovery</h2>
          <p className="mt-2 text-muted">
            {dayNames} are your training days. Today is a rest day — move a little, and leave the neck quiet.
          </p>
          <ul className="mt-4 space-y-2 text-[15px]">
            {RECOVERY.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <SessionHero
          session={chosen}
          kicker={pick === 'plan' ? weekLabel(today, store.settings.cycleOffset) : 'Manual pick'}
          warmupFirst={warmupFirst}
          onWarmup={setWarmupFirst}
          onStart={() => onStart(chosen, chosen !== 'warmup' && warmupFirst)}
          onOpen={onOpen}
        />
      )}

      <div className="grid grid-cols-4 gap-2">
        {(['plan', 'A', 'B', 'warmup'] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={pick === item}
            onClick={() => setPick(item)}
            className={cx(
              'min-h-11 rounded-2xl border text-sm font-medium',
              pick === item ? 'border-ink bg-ink text-paper' : 'border-line bg-card',
            )}
          >
            {item === 'plan' ? 'Plan' : item === 'warmup' ? 'Warm-up' : item}
          </button>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl tracking-tight">Training days</h2>
        <p className="text-sm text-muted">
          {weekLabel(today, store.settings.cycleOffset)}. In order: {dayNames || 'none yet'}.
        </p>
        <div className="flex flex-wrap gap-2">
          {MONDAY_FIRST.map((day) => {
            const on = store.settings.trainingDays.includes(day)
            return (
              <button
                key={day}
                type="button"
                aria-pressed={on}
                onClick={() => toggleDay(day)}
                className={cx(
                  'min-h-11 min-w-11 rounded-full border px-3 text-sm font-medium',
                  on ? 'border-accent bg-accent text-accent-ink' : 'border-line bg-card',
                )}
              >
                {DAY_LABELS[day]}
              </button>
            )
          })}
        </div>
        {hint ? <p className="text-sm text-warn">{hint}</p> : null}
        <button type="button" className={ghost} onClick={store.flipCycle}>
          Flip the week — {store.settings.cycleOffset === 0 ? 'calendar week 1 is A–B–A' : 'this cycle starts on B–A–B'}
        </button>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl tracking-tight">Progression</h2>
        <div className="grid gap-3">
          {PROGRESSION.map((item) => (
            <article key={item.title} className="rounded-3xl border border-line bg-card px-4 py-3">
              <h3 className="font-medium">{item.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{item.body}</p>
            </article>
          ))}
        </div>
      </section>
      <p className="text-sm text-muted">
        Equipment: pull-up bar, rings, 12 kg and 8 kg kettlebells, 4 kg and 2 kg dumbbells, and a couch. No bench.
      </p>
      <span className="sr-only">{EXERCISES.length} exercises in the plan</span>
    </div>
  )
}

function SessionHero({
  session,
  kicker,
  warmupFirst,
  onWarmup,
  onStart,
  onOpen,
}: {
  session: SessionId
  kicker: string
  warmupFirst: boolean
  onWarmup: (value: boolean) => void
  onStart: () => void
  onOpen: (id: string) => void
}) {
  const meta = SESSIONS[session]
  const list = exercisesIn(session)
  return (
    <section className="rounded-[28px] border border-line bg-card p-5 shadow-[var(--shadow)]">
      <p className="text-xs font-medium tracking-wide text-muted uppercase">{kicker}</p>
      <h2 className="mt-1 font-serif text-4xl tracking-tight">{meta.title}</h2>
      <p className="mt-1 text-muted">{meta.subtitle}</p>
      <p className="mt-3 text-sm">
        {list.length} exercises · {meta.minutes}
        <span className="text-muted"> · {meta.tempo}</span>
      </p>
      {session !== 'warmup' ? (
        <label className="mt-4 flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={warmupFirst}
            onChange={(event) => onWarmup(event.target.checked)}
            className="size-5 accent-[var(--accent)]"
          />
          Start with the 5-minute warm-up
        </label>
      ) : null}
      <button type="button" className={`${primary} mt-4`} data-testid="start-session" onClick={onStart}>
        Start {meta.title.toLowerCase()}
      </button>
      <ol className="mt-5 divide-y divide-line">
        {list.map((exercise, index) => (
          <li key={exercise.id}>
            <button type="button" onClick={() => onOpen(exercise.id)} className="flex w-full items-center gap-3 py-3 text-left">
              <span className="w-6 font-serif text-lg text-muted">{index + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{exercise.name}</span>
                <span className="block text-sm text-muted">{exercise.prescription}</span>
              </span>
              <span aria-hidden="true" className="text-muted">
                ›
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}

const primary =
  'inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-accent px-4 font-medium text-accent-ink touch-manipulation'
const ghost =
  'inline-flex min-h-11 items-center justify-center rounded-2xl border border-line bg-card px-4 text-sm font-medium touch-manipulation'
