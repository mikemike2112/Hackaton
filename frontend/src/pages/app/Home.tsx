import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, CardRow, FutureBanner, JobCard, Section, input } from '../../components/app/ui'
import { getTests } from '../../lib/wallet'
import { supabase } from '../../lib/supabase'
import { useApp } from './AppLayout'
import ApplySheet from './ApplySheet'
import type { Job } from '../../../../shared/types'

export default function AppHome() {
  const { codes, profile, jobs, loading, companySession } = useApp()
  const [sel, setSel] = useState<Job | null>(null)
  const shown = profile?.name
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

      {!shown && !loading && !companySession && <Register />}

      {codes.length === 0 ? (
        <>
          <Section title="Inizia da un test">
            <p className="text-sm text-fg/80">1. Scegli un colloquio e fai il test dell’azienda · 2. Se lo superi ottieni un Boost · 3. Usalo per candidarti alle altre aziende che lo accettano, senza rifare il test.</p>
            {loading && <p className="text-sm text-fg/70">Caricamento…</p>}
            <CardRow>
              {jobs.filter(j => !j.preview).slice(0, 6).map((j, i) => <JobCard key={j.id} job={j} index={i} onApply={setSel} tested={!!tests[j.id]} />)}
            </CardRow>
          </Section>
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

function Register() {
  const [mode, setMode] = useState<'reg' | 'login'>('login')
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const reg = mode === 'reg'
  const field = input + ' mt-1 bg-black/5!'
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const email = String(f.get('email')).trim()
    const password = String(f.get('password'))
    const full_name = String(f.get('name') ?? '').trim()
    setErr('')
    setInfo('')
    setBusy(true)
    try {
      if (!supabase) throw Error('Supabase non configurato')
      if (reg) {
        if (full_name.length < 2) throw Error('Inserisci nome e cognome')
        if (new TextEncoder().encode(password).length > 72) throw Error('Usa una password di massimo 72 byte')
        const check = await supabase.from('candidate_profiles').select('id').limit(1)
        if (check.error && check.error.code !== '42501') throw Error('Registrazione in attesa della migrazione 006 su Supabase.')
      }
      const {data, error} = reg
        ? await supabase.auth.signUp({email, password, options: {
            data: { account_type: 'candidate', full_name }, emailRedirectTo: location.origin + '/app',
          }})
        : await supabase.auth.signInWithPassword({email, password})
      if (error) throw error
      if (!data.session) setInfo('Controlla la posta per confermare il tuo indirizzo e poi accedi.')
      else if (data.user?.user_metadata.account_type !== 'candidate') location.assign('/login')
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-[20px] bg-white p-5 text-ink">
      <div className="flex gap-2">{(['reg','login'] as const).map(m =>
        <button key={m} type="button" disabled={busy} onClick={() => {setMode(m); setErr(''); setInfo('')}} aria-pressed={mode === m}
          className={'h-10 flex-1 rounded-full font-bold ' + (mode === m ? 'bg-ink text-white' : 'bg-black/5 text-ink')}>
          {m === 'reg' ? 'Registrati' : 'Accedi'}
        </button>)}</div>
      {reg && <label className="block text-sm font-semibold">Nome e cognome
        <input required name="name" minLength={2} maxLength={80} className={field} autoComplete="name" /></label>}
      <label className="block text-sm font-semibold">Email
        <input type="email" name="email" required maxLength={200} className={field} autoComplete="email" /></label>
      <label className="block text-sm font-semibold">{reg ? 'Password (almeno 12 caratteri)' : 'Password'}
        <input type="password" name="password" required minLength={reg ? 12 : 1} className={field} autoComplete={reg ? 'new-password' : 'current-password'} /></label>
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      {info && <p role="status">{info}</p>}
      <button disabled={busy} className="h-11 w-full rounded-full bg-lime font-bold text-ink">{busy ? 'Attendi…' : reg ? 'Crea profilo' : 'Accedi'}</button>
    </form>
  )
}
