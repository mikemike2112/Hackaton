import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, CardRow, FutureBanner, JobCard, Section, input } from '../../components/app/ui'
import { addCode, getEmail, getName, getTests, setProfile } from '../../lib/wallet'
import { loginCandidate } from '../../api/client'
import { useApp } from './AppLayout'
import CodeForm from './CodeForm'
import ApplySheet from './ApplySheet'
import type { Job } from '../../../../shared/types'

export default function AppHome() {
  const { codes, boosts, jobs, loading } = useApp()
  const [sel, setSel] = useState<Job | null>(null)
  const [name, setName] = useState(() => getName() || boosts[0]?.candidate_name || '')
  const shown = name || boosts[0]?.candidate_name
  const matching = jobs.filter((j) => j.matching_codes.length)
  const tests = getTests()

  return (
    <div className="space-y-8">
      <header className="flex items-center gap-4 pr-16 md:pr-0">
        <Avatar name={shown || '?'} size={64} />
        <div>
          <p className="display-reg text-base">Benvenuto,</p>
          <p className="text-[32px] font-semibold leading-tight">{shown || 'candidato'}</p>
        </div>
      </header>

      {!shown && <Register onDone={setName} />}

      {codes.length === 0 ? (
        <>
          <Section title="Inizia da un test">
            <p className="text-sm text-fg/80">1. Scegli un colloquio e fai il test dell’azienda · 2. Se lo superi ottieni un Boost · 3. Usalo per candidarti alle altre aziende che lo accettano, senza rifare il test.</p>
            {loading && <p className="text-sm text-fg/70">Caricamento…</p>}
            <CardRow>
              {jobs.filter(j => !j.preview).slice(0, 6).map((j, i) => <JobCard key={j.id} job={j} index={i} onApply={setSel} tested={!!tests[j.id]} />)}
            </CardRow>
          </Section>
          <section className="space-y-3 rounded-[20px] bg-white p-5 text-ink">
            <h2 className="display text-2xl">Hai già un certificato?</h2>
            <p className="text-sm font-light">Inserisci il codice: il Boost resta tuo e lo riusi per candidarti ad altre aziende.</p>
            <div className="text-fg [&_label]:text-ink [&_input]:bg-black/5 [&_p]:text-red-600"><CodeForm title="Codice certificato" /></div>
          </section>
        </>
      ) : (
        <Section title="Colloqui che accettano i tuoi Boosts">
          {loading && <p className="text-sm text-fg/70">Caricamento…</p>}
          {!loading && matching.length === 0 && <p className="text-sm text-fg/70">Nessun colloquio per ora: guarda tutti gli annunci.</p>}
          <CardRow>
            {matching.map((j, i) => <JobCard key={j.id} job={j} index={i} onApply={setSel} tested={!!tests[j.id]} />)}
          </CardRow>
        </Section>
      )}

      <Section title="Scopri annunci" light>
        <Link to="/app/colloqui" aria-label="Vai ai colloqui">
          <FutureBanner wide />
        </Link>
      </Section>
      {sel && <ApplySheet job={sel} onClose={() => setSel(null)} />}
    </div>
  )
}

// Registrazione senza account: nome ed email restano su questo dispositivo e precompilano test e candidature.
function Register({ onDone }: { onDone: (name: string) => void }) {
  const [mode, setMode] = useState<'reg' | 'login'>('reg')
  const tab = (m: typeof mode, l: string) => (
    <button type="button" onClick={() => setMode(m)} aria-pressed={mode === m}
      className={`h-10 flex-1 rounded-full font-bold ${mode === m ? 'bg-ink text-white' : 'bg-black/5 text-ink'}`}>{l}</button>
  )
  return (
    <section className="space-y-4 rounded-[20px] bg-white p-5 text-ink">
      <div className="flex gap-2">{tab('reg', 'Registrati')}{tab('login', 'Accedi')}</div>
      {mode === 'reg' ? <RegForm onDone={onDone} /> : <LoginForm onDone={onDone} />}
    </section>
  )
}

const fieldCls = `${input} mt-1 bg-black/5!`

function RegForm({ onDone }: { onDone: (name: string) => void }) {
  const [name, setN] = useState('')
  const [email, setE] = useState(getEmail())
  const [err, setErr] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 2) return setErr('Inserisci nome e cognome')
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr('Inserisci un’email valida')
    setProfile(name.trim(), email.trim())
    onDone(name.trim())
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <h2 className="display text-2xl">Registrati</h2>
      <p className="text-sm font-light">Niente password: bastano nome ed email. Li usiamo per i test e per le richieste di colloquio.</p>
      <label className="block text-sm font-semibold">Nome e cognome
        <input required minLength={2} maxLength={80} value={name} onChange={(e) => setN(e.target.value)} className={fieldCls} autoComplete="name" />
      </label>
      <label className="block text-sm font-semibold">Email
        <input type="email" required maxLength={200} value={email} onChange={(e) => setE(e.target.value)} className={fieldCls} autoComplete="email" />
      </label>
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      <button className="h-11 w-full rounded-full bg-lime font-bold text-ink">Crea profilo</button>
    </form>
  )
}

// Accedi su un altro dispositivo: senza password, si dimostra l'identità con email + un codice certificato.
function LoginForm({ onDone }: { onDone: (name: string) => void }) {
  const { syncCodes } = useApp()
  const [email, setE] = useState(getEmail())
  const [code, setC] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      const r = await loginCandidate({ email: email.trim(), code: code.trim().toUpperCase() })
      setProfile(r.name, r.email)
      r.codes.forEach(addCode)
      syncCodes()
      onDone(r.name)
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <h2 className="display text-2xl">Accedi</h2>
      <p className="text-sm font-light">Niente password: inserisci la tua email e il codice di un certificato ottenuto. Ritrovi profilo e Boosts su questo dispositivo.</p>
      <label className="block text-sm font-semibold">Email
        <input type="email" required maxLength={200} value={email} onChange={(e) => setE(e.target.value)} className={fieldCls} autoComplete="email" />
      </label>
      <label className="block text-sm font-semibold">Codice certificato
        <input required value={code} onChange={(e) => setC(e.target.value)} placeholder="CLD-2026-ABC123" autoCapitalize="characters" className={fieldCls} />
      </label>
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      <button disabled={busy} className="h-11 w-full rounded-full bg-brand font-bold text-white disabled:opacity-50">Accedi</button>
      <p className="text-center text-xs text-ink/60">Non hai ancora un Boost? Registrati e fai il tuo primo test.</p>
    </form>
  )
}
