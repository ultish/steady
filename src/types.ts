export type SessionId = 'A' | 'B' | 'warmup'

export type LogKind = 'reps' | 'seconds'

export type Variation = {
  id: string
  label: string
  hint?: string
}

export type Exercise = {
  id: string
  name: string
  session: SessionId
  prescription: string
  sets: number
  min: number
  max: number
  log: LogKind
  perSide: boolean
  restSec: number
  helper: string
  muscles: string
  tendons: string
  equipment: string
  cues: string[]
  neck: string
  scaleDown: string
  scaleUp: string
  variations: Variation[]
  defaultVariation: string
}

export type Settings = {
  trainingDays: number[]
  cycleOffset: number
  theme: 'system' | 'light' | 'dark'
  restAutoStart: boolean
  tempoPacer: boolean
}

export type SetEntry = {
  exerciseId: string
  setIndex: number
  reps: number | null
  variation: string
  notes: string
  done: boolean
  skipped: boolean
}

export type WorkoutLog = {
  id: string
  date: string
  session: SessionId
  withWarmup: boolean
  startedAt: string
  finishedAt: string | null
  partial: boolean
  sets: SetEntry[]
}

export type ActiveWorkout = {
  id: string
  date: string
  session: SessionId
  withWarmup: boolean
  exerciseIds: string[]
  cursor: number
  sets: SetEntry[]
  startedAt: string
  restEndsAt: number | null
}

export type Persisted = {
  version: 1
  settings: Settings
  logs: WorkoutLog[]
  active: ActiveWorkout | null
}
