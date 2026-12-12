import { createContext } from 'react'
import type { Persisted, SessionId, Settings, WorkoutLog } from '../types.ts'

type AppState = Persisted & { recent: WorkoutLog | null }

export type Store = AppState & {
  updateSettings: (patch: Partial<Settings>) => void
  setTrainingDays: (days: number[]) => void
  flipCycle: () => void
  startWorkout: (session: SessionId, withWarmup: boolean) => void
  logSet: (
    exerciseId: string,
    setIndex: number,
    entry: { reps: number; variation: string; notes: string },
    restSec: number,
  ) => void
  skipExercise: (exerciseId: string) => void
  releaseRest: () => void
  addRest: (ms: number) => void
  endWorkout: (mode: 'save' | 'discard') => void
  clearRecent: () => void
  importBackup: (data: Persisted) => void
}

export const StoreContext = createContext<Store | null>(null)
