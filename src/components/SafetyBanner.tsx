export function SafetyBanner({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="rounded-2xl bg-warn-bg px-3 py-2 text-sm leading-snug text-warn" data-testid="safety-banner">
        <span className="font-semibold text-ink">Neck neutral.</span> Chin tucked, gaze level. Don't crane over the bar or look up.
      </p>
    )
  }
  return (
    <aside className="rounded-3xl bg-warn-bg px-4 py-3.5 text-warn" data-testid="safety-banner">
      <p className="font-serif text-xl tracking-tight text-ink">Neck stays neutral</p>
      <p className="mt-1 text-[15px] leading-relaxed">
        C5/C6 disc bulge. Keep the chin tucked and the gaze level on every rep. Don't crane the chin over the pull-up bar, and don't look up during rows or hinges.
      </p>
    </aside>
  )
}
