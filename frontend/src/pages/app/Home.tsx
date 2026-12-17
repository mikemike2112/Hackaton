import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, FutureBanner, JobCard, Section } from '../../components/app/ui'
import { useApp } from './AppLayout'
import CodeForm from './CodeForm'
import ApplySheet from './ApplySheet'
import type { Job } from '../../../../shared/types'

export default function AppHome() {
  const { codes, boosts, jobs, loading } = useApp()
  const [sel, setSel] = useState<Job | null>(null)
  const name = boosts[0]?.candidate_name
  const matching = jobs.filter((j) => j.matching_codes.length)

  return (
    <div className="space-y-8">
      <header className="flex items-center gap-4">
        <Avatar name={name ?? '?'} size={64} />
        <div>
          <p className="display-reg text-base">Benvenuto,</p>
          <p className="text-[32px] font-semibold leading-tight">{name ?? 'candidato'}</p>
        </div>
      </header>

      {codes.length === 0 ? (
        <section className="space-y-3 rounded-[20px] bg-white p-5 text-ink">
          <h2 className="display text-2xl">Inserisci il codice del tuo certificato</h2>
          <p className="text-sm font-light">Ottieni un Boost superando un test a cui sei stato invitato: il certificato resta tuo e lo riusi per candidarti ad altre aziende.</p>
          <div className="text-white [&_label]:text-ink [&_input]:bg-black/5 [&_p]:text-red-600"><CodeForm title="Codice certificato" /></div>
        </section>
      ) : (
        <Section title="Colloqui che accettano i tuoi Boosts">
          {loading && <p className="text-sm text-white/70">Caricamento…</p>}
          {!loading && matching.length === 0 && <p className="text-sm text-white/70">Nessun colloquio per ora: guarda tutti gli annunci.</p>}
          <div className="fade-x no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-2">
            {matching.map((j, i) => <JobCard key={j.id} job={j} index={i} onApply={setSel} />)}
          </div>
        </Section>
      )}

      <Section title="Scopri annunci" light>
        <Link to="/app/colloqui" aria-label="Vai ai colloqui">
          <FutureBanner />
        </Link>
      </Section>
      {sel && <ApplySheet job={sel} onClose={() => setSel(null)} />}
    </div>
  )
}
