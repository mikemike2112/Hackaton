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
    if (j.preview || j.testOnly || j.photo === -1) return false
    const hay = `${j.accepted_boosts.map(b => b.title).join(' ')} ${j.opening?.brand ?? ''} ${j.title} ${j.company_name} ${j.sector ?? ''} ${j.city ?? ''}`.toLowerCase()
    return (!cat || (j.sector ?? '').toLowerCase().includes(cat) || hay.includes(cat)) && (!text || hay.includes(text))
  })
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
      <Section title="Colloqui per cui sei idoneo">
        {mine.length ? row(mine) : <p className="text-sm text-fg/70">Nessun colloquio accetta i tuoi Boosts{cat || text ? ' con questi filtri' : ''}.</p>}
      </Section>
      <Section title="Altri colloqui" light>
        {others.length ? row(others) : <p className="text-sm text-fg/70">Nessun altro colloquio.</p>}
        {others.length > 0 && <p className="text-sm text-fg/70">Ottieni il Boost indicato per richiedere il colloquio.</p>}
      </Section>
      {sel && <ApplySheet job={sel} onClose={() => setSel(null)} />}
    </div>
  )
}
