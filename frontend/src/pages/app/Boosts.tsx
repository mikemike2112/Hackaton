import { useState } from 'react'
import { BoostCard, SearchBar, Section } from '../../components/app/ui'
import { useApp } from './useApp'

export default function Boosts() {
  const { boosts, jobs } = useApp()
  const [q, setQ] = useState('')
  const t = q.trim().toLowerCase()
  const mine = boosts.filter((b) => !t || `${b.title} ${b.company_name}`.toLowerCase().includes(t))
    .sort((a, b) => b.issued_at.localeCompare(a.issued_at))
  // annuncio d'origine del Boost: serve alla card per la foto (solo Boost ottenuti, niente "da ottenere")
  const jobOf = new Map(jobs.filter(j => !j.opening).flatMap(job => job.accepted_boosts.map(b => [b.id, job] as const)))

  return (
    <div className="space-y-6">
      <h1 className="display text-[32px] leading-tight">Boosts</h1>
      <SearchBar value={q} onChange={setQ} placeholder="Una nuova spinta?…" />
      <Section title="Ottenuti">
        {mine.length === 0 && <p className="text-sm text-fg/70">{t ? 'Nessun Boost ottenuto corrisponde alla ricerca.' : 'Ancora nessun Boost. Supera un test per ottenerlo.'}</p>}
        <div className="grid gap-4 md:grid-cols-2 md:gap-5">{mine.map((b) => <BoostCard key={b.code} boost={b} job={jobOf.get(b.boost_id)} />)}</div>
      </Section>
    </div>
  )
}
