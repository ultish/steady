import type { PhaseDef } from '../figure/types.ts'
import { usePhaseClock } from '../figure/useClock.ts'

const PACER: PhaseDef[] = [
  { key: 'lower', label: 'Lower', seconds: 3, hint: '3s' },
  { key: 'pause', label: 'Pause', seconds: 1, hint: '1s' },
  { key: 'lift', label: 'Lift', seconds: 1, hint: '' },
]

export function TempoPacer() {
  const snap = usePhaseClock(PACER, 'normal', 'pacer')
  const phase = PACER[snap.index] ?? PACER[0]
  const elapsed =
    PACER.slice(0, snap.index).reduce((sum, item) => sum + item.seconds, 0) + snap.t * phase.seconds
  const total = PACER.reduce((sum, item) => sum + item.seconds, 0)
  return (
    <div className="rounded-3xl border border-line bg-card px-4 py-3" data-testid="tempo-pacer">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted uppercase">Tempo</p>
          <p className="font-serif text-2xl leading-none tracking-tight">
            {phase.label}
            {phase.hint ? ` ${phase.hint}` : ''}
          </p>
        </div>
        <p className="tabular-nums text-sm text-muted">{(phase.seconds * (1 - snap.t)).toFixed(1)}s</p>
      </div>
      <div className="relative mt-3 h-3 overflow-hidden rounded-full bg-paper-2">
        <div className="absolute inset-y-0 left-0 w-[60%] border-r border-paper" />
        <div className="absolute inset-y-0 left-[60%] w-[20%] border-r border-paper" />
        <div
          className="absolute top-1/2 size-4 -translate-y-1/2 rounded-full bg-accent shadow"
          style={{ left: `calc(${(elapsed / total) * 100}% - 8px)` }}
        />
      </div>
      <div className="mt-1.5 flex text-[11px] text-muted">
        <span className="w-[60%]">Down 3s</span>
        <span className="w-[20%]">Pause</span>
        <span>Up</span>
      </div>
    </div>
  )
}
