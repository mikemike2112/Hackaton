import { useState } from 'react'
import { IMG, BoostCard, CardRow, JobCover, SearchBar, Section } from '../../components/app/ui'
import { useApp } from './useApp'

export default function Boosts() {
  const { boosts, jobs } = useApp()
  const [q, setQ] = useState('')
  const t = q.trim().toLowerCase()
  const mine = boosts.filter((b) => !t || `${b.title} ${b.company_name}`.toLowerCase().includes(t))
    .sort((a, b) => b.issued_at.localeCompare(a.issued_at))
  // "Da ottenere": boost accettati dagli annunci che non ho
  const have = new Set(boosts.map((b) => b.boost_id))
  const available = new Map(jobs.filter(j => !j.opening).flatMap(job => job.accepted_boosts.map(b => [b.id, { ...b, job }] as const)))
  const previews = jobs.flatMap(job => job.boost_preview ? [{ id: job.id, title: job.boost_preview, job }] : [])
  const missing = [...available.values(), ...previews].filter(b =>
    !have.has(b.id) && [b.title, b.job.sector, b.job.company_name, b.job.title].join(' ').toLowerCase().includes(t))

  return (
    <div className="space-y-6">
      <h1 className="display text-[32px] leading-tight">Boosts</h1>
      <SearchBar value={q} onChange={setQ} placeholder="Una nuova spinta?…" />
      <Section title="Ottenuti">
        {mine.length === 0 && <p className="text-sm text-fg/70">{t ? 'Nessun Boost ottenuto corrisponde alla ricerca.' : 'Ancora nessun Boost. Supera un test per ottenerlo.'}</p>}
        <div className="grid gap-4 md:grid-cols-2 md:gap-5">{mine.map((b) => <BoostCard key={b.code} boost={b} job={available.get(b.boost_id)?.job} />)}</div>
      </Section>
      {missing.length > 0 && (
        <Section title="Da ottenere" light>
          <CardRow wide>
            {missing.map((b) => (
              <article key={b.id} className="w-[298px] shrink-0 md:w-auto overflow-hidden rounded-[10px] bg-white text-ink">
                <div className="h-[135px] overflow-hidden">
                  {b.job.photo === -1
                    ? <img src={IMG + 'cert-bartending.jpg'} alt="" className="h-full w-full object-cover" />
                    : <JobCover job={b.job} />}
                </div>
                <div className="space-y-1 p-3">
                  <p className="text-xs font-medium text-brand">{b.job.sector}</p>
                  <h3 className="text-base font-semibold leading-tight">{b.title}</h3>
                  <p className="text-sm">{b.job.title} · {b.job.company_name}</p>
                  <p className="text-xs text-ink/70">{b.job.preview ? 'Boost di prova · Anteprima' : 'Lo ottieni superando il test aziendale.'}</p>
                </div>
              </article>
            ))}
          </CardRow>
        </Section>
      )}
    </div>
  )
}
