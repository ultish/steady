import { SESSIONS, exerciseById } from '../data/routine.ts'
import { ExerciseAnimation } from '../figure/ExerciseAnimation.tsx'
import { SafetyBanner } from './SafetyBanner.tsx'

export function DemoView({
  exerciseId,
  onBack,
  onStart,
}: {
  exerciseId: string
  onBack: () => void
  onStart: () => void
}) {
  const exercise = exerciseById(exerciseId)
  if (!exercise) {
    return (
      <div className="space-y-4">
        <button type="button" onClick={onBack} className="text-sm font-medium text-muted">
          ← Back
        </button>
        <p>That exercise is not in the plan.</p>
      </div>
    )
  }
  const session = SESSIONS[exercise.session]
  return (
    <div className="space-y-5" data-testid="demo-view">
      <button type="button" onClick={onBack} className="text-sm font-medium text-muted">
        ← Back
      </button>
      <div>
        <p className="text-sm text-muted">{session.title}</p>
        <h1 className="font-serif text-4xl tracking-tight">{exercise.name}</h1>
        <p className="mt-1 text-muted">
          {exercise.prescription} · {exercise.equipment}
        </p>
      </div>
      <SafetyBanner compact />
      <ExerciseAnimation exerciseId={exercise.id} />
      <section className="rounded-3xl border border-good/30 bg-good-soft px-4 py-3">
        <h2 className="text-sm font-semibold tracking-wide text-good uppercase">Neck</h2>
        <p className="mt-1 leading-relaxed">{exercise.neck}</p>
      </section>
      <section>
        <h2 className="font-serif text-2xl tracking-tight">Form</h2>
        <ul className="mt-2 space-y-2">
          {exercise.cues.map((cue) => (
            <li key={cue} className="flex gap-2 leading-relaxed">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
              <span>{cue}</span>
            </li>
          ))}
        </ul>
      </section>
      <dl className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-3xl border border-line bg-card px-4 py-3">
          <dt className="text-xs font-medium tracking-wide text-muted uppercase">Muscles</dt>
          <dd className="mt-1">{exercise.muscles}</dd>
        </div>
        <div className="rounded-3xl border border-line bg-card px-4 py-3">
          <dt className="text-xs font-medium tracking-wide text-muted uppercase">Tendons</dt>
          <dd className="mt-1">{exercise.tendons}</dd>
        </div>
      </dl>
      <div className="grid gap-3 sm:grid-cols-2">
        <article className="rounded-3xl border border-line bg-card px-4 py-3">
          <h2 className="text-sm font-semibold">Easier</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">{exercise.scaleDown}</p>
        </article>
        <article className="rounded-3xl border border-line bg-card px-4 py-3">
          <h2 className="text-sm font-semibold">Harder</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">{exercise.scaleUp}</p>
        </article>
      </div>
      <button
        type="button"
        onClick={onStart}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-accent font-medium text-accent-ink"
      >
        Start {session.title.toLowerCase()}
      </button>
    </div>
  )
}
