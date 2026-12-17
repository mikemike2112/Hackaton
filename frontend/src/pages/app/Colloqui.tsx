import { useState } from 'react'
import type { Job } from '../../../../shared/types'
import { CategoryRow, JobCard, SearchBar, Section } from '../../components/app/ui'
import { useApp } from './AppLayout'
import ApplySheet from './ApplySheet'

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

  const row = (list: Job[]) => (
    <div className="fade-x no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-2">
      {list.map((j, i) => <JobCard key={j.id} job={j} index={i} onApply={setSel} />)}
    </div>
  )

  return (
    <div className="space-y-6">
      <h1 className="display text-[32px] leading-tight">Colloqui</h1>
      <SearchBar value={q} onChange={setQ} placeholder="Un nuovo colloquio?…" />
      <CategoryRow active={cat} onPick={setCat} />
      {loading && <p className="text-sm text-white/70">Caricamento…</p>}
      <Section title="Accettano i tuoi Boosts">
        {mine.length ? row(mine) : <p className="text-sm text-white/70">Nessun colloquio accetta i tuoi Boosts{cat || text ? ' con questi filtri' : ''}.</p>}
      </Section>
      <Section title="Altri colloqui" light>
        {others.length ? row(others) : <p className="text-sm text-white/70">Nessun altro colloquio.</p>}
        {others.length > 0 && (
          <p className="text-xs text-white/60">Serve un boost: {[...new Set(others.flatMap((j) => j.accepted_boosts.map((b) => b.title)))].slice(0, 3).join(', ')}…</p>
        )}
      </Section>
      {sel && <ApplySheet job={sel} onClose={() => setSel(null)} />}
    </div>
  )
}
