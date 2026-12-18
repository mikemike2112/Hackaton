import { useState } from 'react'
import { IMG, BoostCard, CardRow, Ring, SearchBar, Section } from '../../components/app/ui'
import { useApp } from './AppLayout'
import CodeForm from './CodeForm'

const certImg = (s: string | null) => /ristor|cucin|bar/i.test(s ?? '') ? 'cert-bartending.jpg' : /ingles/i.test(s ?? '') ? 'cert-inglese.jpg' : /haccp|igiene/i.test(s ?? '') ? 'cert-haccp.jpg' : 'cert-miseenplace.jpg'

export default function Boosts() {
  const { boosts, jobs } = useApp()
  const [q, setQ] = useState('')
  const t = q.trim().toLowerCase()
  const mine = boosts.filter((b) => !t || `${b.title} ${b.company_name}`.toLowerCase().includes(t))
    .sort((a, b) => b.issued_at.localeCompare(a.issued_at))
  // "Da ottenere": boost accettati dagli annunci che non ho
  const have = new Set(boosts.map((b) => b.boost_id))
  const missing = [...new Map(jobs.flatMap((j) => j.accepted_boosts.map((b) => [b.id, { ...b, sector: j.sector }] as const))).values()]
    .filter((b) => !have.has(b.id))

  return (
    <div className="space-y-6">
      <h1 className="display text-[32px] leading-tight">Boosts</h1>
      <SearchBar value={q} onChange={setQ} placeholder="Una nuova spinta?…" />
      <Section title="Ottenuti">
        {mine.length === 0 && <p className="text-sm text-fg/70">Ancora nessun Boost: aggiungi il codice di un certificato.</p>}
        <div className="grid gap-4 md:grid-cols-2 md:gap-5">{mine.map((b) => <BoostCard key={b.code} boost={b} />)}</div>
        <div className="md:max-w-md"><CodeForm title="Aggiungi un codice certificato" /></div>
      </Section>
      {missing.length > 0 && (
        <Section title="Da ottenere" light>
          <CardRow wide>
            {missing.map((b) => (
              <article key={b.id} className="w-[298px] shrink-0 md:w-auto overflow-hidden rounded-[10px] bg-white text-ink">
                <img src={IMG + certImg(b.sector ?? b.title)} alt="" className="h-[135px] w-full object-cover" loading="lazy" />
                <div className="space-y-1 p-3">
                  <h3 className="line-clamp-1 text-base font-semibold">{b.title}</h3>
                  <p className="flex items-center gap-2 text-[13px] font-light">Versatilità <Ring pct={60} color="#BFFF00" size={18} /></p>
                  <button disabled title="Serve un invito di un'azienda" aria-label={`Ottieni ${b.title}: serve un invito di un'azienda`}
                    className="display-med h-9 w-full rounded-full bg-lime text-base text-ink disabled:opacity-50">Ottieni</button>
                  <p className="text-xs text-ink/60">Lo ottieni superando il test di un’azienda.</p>
                </div>
              </article>
            ))}
          </CardRow>
        </Section>
      )}
    </div>
  )
}
