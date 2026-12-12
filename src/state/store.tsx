import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { playlist } from '../data/routine.ts'
import { loadPersisted, savePersisted } from '../lib/storage.ts'
import { localISO } from '../lib/dates.ts'
import type { ActiveWorkout, Persisted, SetEntry, WorkoutLog } from '../types.ts'
import { StoreContext, type Store } from './context.ts'

type AppState = Persisted & { recent: WorkoutLog | null }

function blankSet(exerciseId: string, setIndex: number, variation: string): SetEntry {
  return { exerciseId, setIndex, reps: null, variation, notes: '', done: false, skipped: false }
}

function toLog(active: ActiveWorkout, partial: boolean): WorkoutLog {
  return {
    id: active.id,
    date: active.date,
    session: active.session,
    withWarmup: active.withWarmup,
    startedAt: active.startedAt,
    finishedAt: new Date().toISOString(),
    partial,
    sets: active.sets,
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => ({ ...loadPersisted(), recent: null }))

  useEffect(() => {
    savePersisted({
      version: 1,
      settings: state.settings,
      logs: state.logs,
      active: state.active,
    })
  }, [state.settings, state.logs, state.active])

  useEffect(() => {
    const root = document.documentElement
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const query = new URLSearchParams(window.location.search).get('theme')
      const theme = query === 'dark' || query === 'light' || query === 'system' ? query : state.settings.theme
      const dark = theme === 'dark' || (theme === 'system' && media.matches)
      root.classList.toggle('dark', dark)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#101311' : '#f3efe6')
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [state.settings.theme])

  const api = useMemo<Store>(() => {
    const update = (recipe: (current: AppState) => AppState) => setState((current) => recipe(current))
    return {
      ...state,
      updateSettings: (patch) => update((current) => ({ ...current, settings: { ...current.settings, ...patch } })),
      setTrainingDays: (days) =>
        update((current) => ({ ...current, settings: { ...current.settings, trainingDays: days } })),
      flipCycle: () =>
        update((current) => ({
          ...current,
          settings: { ...current.settings, cycleOffset: current.settings.cycleOffset === 0 ? 1 : 0 },
        })),
      startWorkout: (session, withWarmup) =>
        update((current) => {
          const logs = [...current.logs]
          if (current.active?.sets.some((set) => set.done)) logs.push(toLog(current.active, true))
          const list = playlist(session, withWarmup)
          return {
            ...current,
            logs,
            recent: null,
            active: {
              id: crypto.randomUUID(),
              date: localISO(),
              session,
              withWarmup,
              exerciseIds: list.map((exercise) => exercise.id),
              cursor: 0,
              sets: list.flatMap((exercise) =>
                Array.from({ length: exercise.sets }, (_, setIndex) =>
                  blankSet(exercise.id, setIndex, exercise.defaultVariation),
                ),
              ),
              startedAt: new Date().toISOString(),
              restEndsAt: null,
            },
          }
        }),
      logSet: (exerciseId, setIndex, entry, restSec) =>
        update((current) => {
          if (!current.active) return current
          const sets = current.active.sets.map((set) =>
            set.exerciseId === exerciseId && set.setIndex === setIndex
              ? { ...set, ...entry, done: true, skipped: false }
              : set,
          )
          const allDone = sets.every((set) => set.done || set.skipped)
          if (allDone) {
            const log = toLog({ ...current.active, sets }, sets.some((set) => set.skipped))
            return { ...current, active: null, logs: [...current.logs, log], recent: log }
          }
          const restEndsAt = current.settings.restAutoStart ? Date.now() + restSec * 1000 : null
          return { ...current, active: { ...current.active, sets, restEndsAt } }
        }),
      skipExercise: (exerciseId) =>
        update((current) => {
          if (!current.active) return current
          const sets = current.active.sets.map((set) =>
            set.exerciseId === exerciseId && !set.done ? { ...set, skipped: true } : set,
          )
          const unfinished = current.active.exerciseIds.findIndex(
            (id, index) =>
              index > current.active!.cursor &&
              sets.some((set) => set.exerciseId === id && !set.done && !set.skipped),
          )
          if (unfinished === -1) {
            if (!sets.some((set) => set.done)) return { ...current, active: null }
            const log = toLog({ ...current.active, sets }, true)
            return { ...current, active: null, logs: [...current.logs, log], recent: log }
          }
          return { ...current, active: { ...current.active, sets, cursor: unfinished, restEndsAt: null } }
        }),
      releaseRest: () =>
        update((current) => {
          if (!current.active) return current
          const active = current.active
          const id = active.exerciseIds[active.cursor]
          const mine = active.sets.filter((set) => set.exerciseId === id)
          const exerciseDone = mine.length > 0 && mine.every((set) => set.done || set.skipped)
          if (!exerciseDone) return { ...current, active: { ...active, restEndsAt: null } }
          const next = active.exerciseIds.findIndex(
            (exerciseId, index) =>
              index > active.cursor &&
              active.sets.some((set) => set.exerciseId === exerciseId && !set.done && !set.skipped),
          )
          if (next === -1) {
            const log = toLog(active, active.sets.some((set) => !set.done))
            return { ...current, active: null, logs: [...current.logs, log], recent: log }
          }
          return { ...current, active: { ...active, cursor: next, restEndsAt: null } }
        }),
      addRest: (ms) =>
        update((current) => {
          if (!current.active?.restEndsAt) return current
          const base = Math.max(Date.now(), current.active.restEndsAt)
          return { ...current, active: { ...current.active, restEndsAt: base + ms } }
        }),
      endWorkout: (mode) =>
        update((current) => {
          if (!current.active) return current
          if (mode === 'discard' || !current.active.sets.some((set) => set.done)) {
            return { ...current, active: null }
          }
          const log = toLog(current.active, true)
          return { ...current, active: null, logs: [...current.logs, log], recent: log }
        }),
      clearRecent: () => update((current) => ({ ...current, recent: null })),
      importBackup: (data) => update(() => ({ ...data, recent: null })),
    }
  }, [state])

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>
}
