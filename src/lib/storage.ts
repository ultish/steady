import type { ActiveWorkout, Persisted, Settings, WorkoutLog } from '../types.ts'
import { planForDate } from './schedule.ts'
import { addDays, localISO } from './dates.ts'

export const STORAGE_KEY = 'steady.v1'

export const defaultSettings: Settings = {
  trainingDays: [1, 3, 5],
  cycleOffset: 0,
  theme: 'system',
  restAutoStart: true,
  tempoPacer: true,
}

export function defaultPersisted(): Persisted {
  return { version: 1, settings: defaultSettings, logs: [], active: null }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function sanitizeSettings(value: unknown): Settings {
  const base = { ...defaultSettings }
  if (!isRecord(value)) return base
  if (Array.isArray(value.trainingDays)) {
    const days = value.trainingDays.filter(
      (day): day is number => typeof day === 'number' && day >= 0 && day <= 6,
    )
    if (days.length > 0) base.trainingDays = [...new Set(days)].slice(0, 3)
  }
  if (typeof value.cycleOffset === 'number' && Number.isFinite(value.cycleOffset)) {
    base.cycleOffset = Math.abs(Math.trunc(value.cycleOffset)) % 2
  }
  if (value.theme === 'light' || value.theme === 'dark' || value.theme === 'system') {
    base.theme = value.theme
  }
  if (typeof value.restAutoStart === 'boolean') base.restAutoStart = value.restAutoStart
  if (typeof value.tempoPacer === 'boolean') base.tempoPacer = value.tempoPacer
  return base
}

function isSession(value: unknown): value is WorkoutLog['session'] {
  return value === 'A' || value === 'B' || value === 'warmup'
}

function sanitizeLog(value: unknown): WorkoutLog | null {
  if (!isRecord(value)) return null
  if (typeof value.id !== 'string' || typeof value.date !== 'string') return null
  if (!isSession(value.session) || !Array.isArray(value.sets)) return null
  return {
    id: value.id,
    date: value.date,
    session: value.session,
    withWarmup: value.withWarmup === true,
    startedAt: typeof value.startedAt === 'string' ? value.startedAt : value.date,
    finishedAt: typeof value.finishedAt === 'string' ? value.finishedAt : null,
    partial: value.partial === true,
    sets: value.sets.filter(isRecord).map((set) => ({
      exerciseId: typeof set.exerciseId === 'string' ? set.exerciseId : '',
      setIndex: typeof set.setIndex === 'number' ? set.setIndex : 0,
      reps: typeof set.reps === 'number' ? set.reps : null,
      variation: typeof set.variation === 'string' ? set.variation : '',
      notes: typeof set.notes === 'string' ? set.notes : '',
      done: set.done === true,
      skipped: set.skipped === true,
    })),
  }
}

function sanitizeActive(value: unknown): ActiveWorkout | null {
  if (!isRecord(value)) return null
  if (typeof value.id !== 'string' || typeof value.date !== 'string') return null
  if (!isSession(value.session)) return null
  if (!Array.isArray(value.exerciseIds) || !Array.isArray(value.sets)) return null
  const log = sanitizeLog(value)
  if (!log) return null
  return {
    ...log,
    exerciseIds: value.exerciseIds.filter((id): id is string => typeof id === 'string'),
    cursor: typeof value.cursor === 'number' ? value.cursor : 0,
    restEndsAt: typeof value.restEndsAt === 'number' ? value.restEndsAt : null,
  }
}

export function sanitizePersisted(value: unknown): Persisted | null {
  if (!isRecord(value)) return null
  const logs = Array.isArray(value.logs)
    ? value.logs.map(sanitizeLog).filter((log): log is WorkoutLog => log !== null)
    : []
  return {
    version: 1,
    settings: sanitizeSettings(value.settings),
    logs,
    active: sanitizeActive(value.active),
  }
}

export function loadPersisted(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultPersisted()
    return sanitizePersisted(JSON.parse(raw)) ?? defaultPersisted()
  } catch {
    return defaultPersisted()
  }
}

export function savePersisted(data: Persisted) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function finishedTrainingDates(logs: WorkoutLog[]): Set<string> {
  const dates = new Set<string>()
  for (const log of logs) {
    if (log.finishedAt && (log.session === 'A' || log.session === 'B')) dates.add(log.date)
  }
  return dates
}

/**
 * Consecutive scheduled training days completed, walking backward.
 * Today doesn't break the streak if it isn't done yet. Rest days are skipped.
 */
export function trainingStreak(logs: WorkoutLog[], settings: Settings, today = new Date()): number {
  const done = finishedTrainingDates(logs)
  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if (planForDate(cursor, settings.trainingDays, settings.cycleOffset) !== 'rest') {
    if (!done.has(localISO(cursor))) cursor = addDays(cursor, -1)
  }
  let streak = 0
  for (let i = 0; i < 370; i++) {
    const plan = planForDate(cursor, settings.trainingDays, settings.cycleOffset)
    if (plan === 'rest') {
      cursor = addDays(cursor, -1)
      continue
    }
    if (!done.has(localISO(cursor))) break
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

export function lastPerformance(
  logs: WorkoutLog[],
  exerciseId: string,
): { date: string; reps: number; variation: string } | null {
  const sorted = [...logs].sort((a, b) => (a.date < b.date ? 1 : -1))
  for (const log of sorted) {
    const sets = log.sets.filter((set) => set.exerciseId === exerciseId && set.done && !set.skipped)
    if (sets.length === 0) continue
    const best = sets.reduce((top, set) => ((set.reps ?? 0) > (top.reps ?? 0) ? set : top))
    return { date: log.date, reps: best.reps ?? 0, variation: best.variation }
  }
  return null
}
