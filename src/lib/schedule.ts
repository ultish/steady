import type { SessionId } from '../types.ts'
import { daysBetween, mondayIndex, startOfWeek } from './dates.ts'

/** Monday 1 Jan 2024, the anchor for week 1 of the A–B–A / B–A–B cycle. */
const EPOCH = new Date(2024, 0, 1)

export type DayPlan = 'A' | 'B' | 'rest'

/**
 * Week 1 (even index from the epoch, plus the user's flip) is A–B–A.
 * Week 2 is B–A–B. Training days are ordered Monday-first.
 */
export function weekParity(date: Date, cycleOffset: number): 0 | 1 {
  const monday = startOfWeek(date)
  const weeks = Math.floor(daysBetween(monday, EPOCH) / 7)
  return ((((weeks + cycleOffset) % 2) + 2) % 2) as 0 | 1
}

export function sortedTrainingDays(days: number[]): number[] {
  return [...days].sort((a, b) => mondayIndex(a) - mondayIndex(b))
}

export function planForDate(date: Date, trainingDays: number[], cycleOffset: number): DayPlan {
  const sorted = sortedTrainingDays(trainingDays)
  const idx = sorted.indexOf(date.getDay())
  if (idx < 0) return 'rest'
  const pattern = weekParity(date, cycleOffset) === 0 ? ['A', 'B', 'A'] : ['B', 'A', 'B']
  return pattern[idx % 3] as 'A' | 'B'
}

export function weekLabel(date: Date, cycleOffset: number): string {
  return weekParity(date, cycleOffset) === 0 ? 'Week 1 · A–B–A' : 'Week 2 · B–A–B'
}

export function isTrainingSession(session: SessionId): session is 'A' | 'B' {
  return session === 'A' || session === 'B'
}
