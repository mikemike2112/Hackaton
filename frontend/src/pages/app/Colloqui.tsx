import { useState } from 'react'
import type { Job } from '../../../../shared/types'
import { CardRow, CategoryRow, JobCard, SearchBar, Section } from '../../components/app/ui'
import { useApp } from './AppLayout'
import ApplySheet from './ApplySheet'
import { getTests } from '../../lib/wallet'

export default function Colloqui() {
  const { jobs, loading } = useApp()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [sel, setSel] = useState<Job | null>(null)

  const text = q.trim().toLowerCase()
  const shown = jobs.filter((j) => {
    const hay = `${j.title} ${j.company_name} ${j.sector ?? ''} ${j.city ?? ''}`.toLowerCase()
    return (!cat || (j.sector ?? '').toLowerCase().includes(cat) || hay.includes(cat)) && (!text || hay.includes(text))
  })
  const mine = shown.filter((j) => j.matching_codes.length)
  const others = shown.filter((j) => !j.matching_codes.length)

  const tests = getTests()
  const row = (list: Job[]) => (
    <CardRow>
      {list.map((j, i) => <JobCard key={j.id} job={j} index={i} onApply={setSel} tested={!!tests[j.id]} />)}
    </CardRow>
  )

  return (
    <div className="space-y-6">
      <h1 className="display text-[32px] leading-tight">Colloqui</h1>
      <SearchBar value={q} onChange={setQ} placeholder="Un nuovo colloquio?…" />
      <CategoryRow active={cat} onPick={setCat} />
      {loading && <p className="text-sm text-fg/70">Caricamento…</p>}
      <Section title="Accettano i tuoi Boosts">
        {mine.length ? row(mine) : <p className="text-sm text-fg/70">Nessun colloquio accetta i tuoi Boosts{cat || text ? ' con questi filtri' : ''}.</p>}
      </Section>
      <Section title="Altri colloqui" light>
        {others.length ? row(others) : <p className="text-sm text-fg/70">Nessun altro colloquio.</p>}
        {others.length > 0 && <p className="text-sm text-fg/70">Fai il test dell’azienda: se lo superi ottieni il Boost e lo riusi con le altre.</p>}
      </Section>
      {sel && <ApplySheet job={sel} onClose={() => setSel(null)} />}
    </div>
  )
}
