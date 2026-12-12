import { useState } from 'react'
import { AuditFilm } from './figure/AuditFilm.tsx'
import { DemoView } from './components/DemoView.tsx'
import { exerciseById } from './data/routine.ts'
import { LearnView } from './components/LearnView.tsx'
import { ProgressView } from './components/ProgressView.tsx'
import { TodayView } from './components/TodayView.tsx'
import { WorkoutView } from './components/WorkoutView.tsx'
import { cx } from './lib/cx.ts'
import { StoreProvider } from './state/store.tsx'
import { useStore } from './state/useStore.ts'
import type { SessionId } from './types.ts'

type View =
  | { name: 'today' }
  | { name: 'learn' }
  | { name: 'demo'; exerciseId: string }
  | { name: 'workout' }
  | { name: 'progress' }

export default function App() {
  const params = new URLSearchParams(window.location.search)
  const audit = params.get('audit')
  return (
    <StoreProvider>
      {audit ? <AuditFilm which={audit} /> : <Shell demoId={params.get('demo')} />}
    </StoreProvider>
  )
}

function Shell({ demoId }: { demoId: string | null }) {
  const store = useStore()
  const [view, setView] = useState<View>(demoId ? { name: 'demo', exerciseId: demoId } : { name: 'today' })
  const focus = view.name === 'workout' || view.name === 'demo'

  const start = (session: SessionId, withWarmup: boolean) => {
    if (store.active && store.active.session === session && store.active.withWarmup === withWarmup) {
      setView({ name: 'workout' })
      return
    }
    store.startWorkout(session, withWarmup)
    setView({ name: 'workout' })
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl">
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col justify-between border-r border-line px-4 py-6 md:flex">
        <div>
          <Brand />
          <nav className="mt-8 grid gap-1" aria-label="Primary">
            <NavButton current={view.name === 'today'} onClick={() => setView({ name: 'today' })}>
              Today
            </NavButton>
            <NavButton current={view.name === 'learn' || view.name === 'demo'} onClick={() => setView({ name: 'learn' })}>
              Learn
            </NavButton>
            <NavButton current={view.name === 'progress'} onClick={() => setView({ name: 'progress' })}>
              Progress
            </NavButton>
          </nav>
        </div>
        <ThemeButton />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 px-4 py-4 md:hidden">
          <Brand />
          <ThemeButton />
        </header>
        <main id="main" className={cx('flex-1 px-4 md:px-8', focus ? 'pb-10' : 'pb-28 md:pb-16')}>
          {view.name === 'today' ? (
            <TodayView
              onStart={start}
              onOpen={(exerciseId) => setView({ name: 'demo', exerciseId })}
              onResume={() => setView({ name: 'workout' })}
            />
          ) : null}
          {view.name === 'learn' ? <LearnView onOpen={(exerciseId) => setView({ name: 'demo', exerciseId })} /> : null}
          {view.name === 'demo' ? (
            <DemoView
              exerciseId={view.exerciseId}
              onBack={() => setView({ name: 'learn' })}
              onStart={() => {
                const session = sessionOf(view.exerciseId)
                start(session, session !== 'warmup')
              }}
            />
          ) : null}
          {view.name === 'workout' ? <WorkoutView onExit={() => setView({ name: 'today' })} /> : null}
          {view.name === 'progress' ? <ProgressView /> : null}
        </main>
        {focus ? null : (
          <nav
            className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 py-2 backdrop-blur md:hidden"
            style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
            aria-label="Primary"
          >
            <div className="mx-auto grid max-w-lg grid-cols-3 gap-2">
              <Tab current={view.name === 'today'} onClick={() => setView({ name: 'today' })} label="Today" />
              <Tab current={view.name === 'learn'} onClick={() => setView({ name: 'learn' })} label="Learn" />
              <Tab current={view.name === 'progress'} onClick={() => setView({ name: 'progress' })} label="Progress" />
            </div>
          </nav>
        )}
      </div>
    </div>
  )
}

function sessionOf(exerciseId: string): SessionId {
  return exerciseById(exerciseId)?.session ?? 'A'
}

function Brand() {
  return (
    <div>
      <p className="font-serif text-2xl leading-none tracking-tight">Steady</p>
      <p className="mt-1 text-xs text-muted">Tendon · strength · balance</p>
    </div>
  )
}

function ThemeButton() {
  const store = useStore()
  const next = store.settings.theme === 'system' ? 'light' : store.settings.theme === 'light' ? 'dark' : 'system'
  const label = store.settings.theme === 'system' ? 'Theme: system' : store.settings.theme === 'light' ? 'Theme: light' : 'Theme: dark'
  return (
    <button
      type="button"
      className="rounded-full border border-line bg-card px-3 py-2 text-sm"
      aria-label={label}
      onClick={() => store.updateSettings({ theme: next })}
    >
      {store.settings.theme === 'dark' ? 'Dark' : store.settings.theme === 'light' ? 'Light' : 'Auto'}
    </button>
  )
}

function NavButton({ current, onClick, children }: { current: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-current={current ? 'page' : undefined}
      onClick={onClick}
      className={cx('rounded-2xl px-3 py-2.5 text-left font-medium', current ? 'bg-accent text-accent-ink' : 'text-muted hover:bg-card')}
    >
      {children}
    </button>
  )
}

function Tab({ current, onClick, label }: { current: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-current={current ? 'page' : undefined}
      onClick={onClick}
      className={cx('min-h-12 rounded-2xl text-sm font-medium', current ? 'bg-accent text-accent-ink' : 'text-muted')}
    >
      {label}
    </button>
  )
}
