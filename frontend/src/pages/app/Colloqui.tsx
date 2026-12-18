import { useState } from 'react'
import type { Job } from '../../../../shared/types'
import { CardRow, CategoryRow, JobCard, SearchBar, Section } from '../../components/app/ui'
import { useApp } from './useApp'
import ApplySheet from './ApplySheet'
import { getTests } from '../../lib/wallet'

export default function Colloqui() {
  const { jobs, loading } = useApp()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [sel, setSel] = useState<Job | null>(null)

  const text = q.trim().toLowerCase()
  const shown = jobs.filter((j) => {
    if (!j.opening) return false // solo i colloqui veri (card col marchio): niente test, anteprime o quiz
    const hay = `${j.accepted_boosts.map(b => b.title).join(' ')} ${j.opening?.brand ?? ''} ${j.title} ${j.company_name} ${j.sector ?? ''} ${j.city ?? ''}`.toLowerCase()
    return (!cat || (j.sector ?? '').toLowerCase().includes(cat) || hay.includes(cat)) && (!text || hay.includes(text))
  })
  // ogni colloquio richiede un Boost: prima quelli per cui ho già un Boost accettato, poi tutti gli altri
  const mine = shown.filter((j) => j.matching_codes.length)
  const others = shown.filter((j) => !j.matching_codes.length)

  const tests = getTests()
  const row = (list: Job[]) => (
    <CardRow wide>
      {list.map((j, i) => <JobCard key={j.id} job={j} index={i} onApply={setSel} tested={!!tests[j.id]} />)}
    </CardRow>
  )

  return (
    <div className="space-y-6">
      <h1 className="display text-[32px] leading-tight">Colloqui</h1>
      <SearchBar value={q} onChange={setQ} placeholder="Un nuovo colloquio?…" />
      <CategoryRow active={cat} onPick={setCat} />
      {loading && <p className="text-sm text-fg/70">Caricamento…</p>}
      {/* solo colloqui (i test stanno nella home) */}
      <Section title="Colloqui per cui sei idoneo">
        {mine.length ? row(mine) : !loading && <p className="text-sm text-fg/70">Nessun colloquio accetta ancora i tuoi Boost{cat || text ? ' con questi filtri' : ''}. Ottienili dai test nella home.</p>}
      </Section>
      <Section title="Tutti gli altri colloqui" light>
        {others.length ? row(others) : !loading && <p className="text-sm text-fg/70">Nessun altro colloquio{cat || text ? ' con questi filtri' : ''}.</p>}
      </Section>
      {sel && <ApplySheet job={sel} onClose={() => setSel(null)} />}
    </div>
  )
}
