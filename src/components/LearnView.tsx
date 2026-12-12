import { PROGRESSION, SESSIONS, exercisesIn } from '../data/routine.ts'
import type { SessionId } from '../types.ts'
import { SafetyBanner } from './SafetyBanner.tsx'

const ORDER: SessionId[] = ['warmup', 'A', 'B']

export function LearnView({ onOpen }: { onOpen: (exerciseId: string) => void }) {
  return (
    <div className="space-y-6" data-testid="learn-view">
      <div>
        <p className="text-sm text-muted">Form, tempo, and how to scale</p>
        <h1 className="font-serif text-4xl tracking-tight">Learn</h1>
      </div>
      <SafetyBanner />
      {ORDER.map((session) => (
        <section key={session} className="space-y-2">
          <h2 className="font-serif text-2xl tracking-tight">{SESSIONS[session].title}</h2>
          <ul className="overflow-hidden rounded-[28px] border border-line bg-card">
            {exercisesIn(session).map((exercise) => (
              <li key={exercise.id} className="border-b border-line last:border-b-0">
                <button type="button" onClick={() => onOpen(exercise.id)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{exercise.name}</span>
                    <span className="block text-sm text-muted">
                      {exercise.prescription} · {exercise.equipment}
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-muted">
                    ›
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="space-y-3">
        <h2 className="font-serif text-2xl tracking-tight">Progression</h2>
        {PROGRESSION.map((item) => (
          <article key={item.title} className="rounded-3xl border border-line bg-card px-4 py-3">
            <h3 className="font-medium">{item.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{item.body}</p>
          </article>
        ))}
      </section>
    </div>
  )
}
