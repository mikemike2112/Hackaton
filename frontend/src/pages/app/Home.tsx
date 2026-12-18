import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { FutureBanner } from '../../components/app/FutureBanner'
import { Avatar, CardRow, JobCard, Section, input } from '../../components/app/ui'
import { getTests } from '../../lib/wallet'
import { supabase } from '../../lib/supabase'
import { useApp } from './useApp'
import ApplySheet from './ApplySheet'
import type { Job } from '../../../../shared/types'

export default function AppHome() {
  const { codes, profile, jobs, loading, companySession } = useApp()
  const [sel, setSel] = useState<Job | null>(null)
  const shown = profile?.name
  const matching = jobs.filter(j => !j.testOnly && !j.preview && j.matching_codes.length)
  const tests = getTests()
  useEffect(() => {
    if (!loading && window.location.hash === '#test') document.getElementById('test')?.scrollIntoView()
  }, [loading])

  return (
    <div className="space-y-8">
      {/* saluto solo dopo l'accesso: prima c'è il form */}
      {shown && (
        <header className="flex items-center gap-4 pr-16 md:pr-0">
          <Avatar name={shown} size={64} />
          <div>
            <p className="display-reg text-base">Benvenuto,</p>
            <p className="text-[32px] font-semibold leading-tight">{shown}</p>
          </div>
        </header>
      )}

      {!shown && !loading && !companySession && <Register />}
      {companySession && (
        <div className="space-y-3 rounded-[20px] bg-white scheme-light p-5 text-ink">
          <p className="font-semibold">Sei entrato con un account aziendale.</p>
          <Link to="/azienda" className="block h-11 w-full rounded-full bg-lime text-center font-bold leading-[44px] text-ink">Vai all’area aziende</Link>
        </div>
      )}

      {codes.length > 0 && (
        <Section title="Colloqui per cui sei idoneo">
          {!loading && !matching.length && <p>Al momento nessuna offerta accetta i tuoi Boost.</p>}
          <CardRow wide>
            {matching.map((job, i) => <JobCard key={job.id} job={job} index={i} onApply={setSel} />)}
          </CardRow>
          <Link className="inline-block underline" to="/app/colloqui">Vedi tutte le offerte</Link>
        </Section>
      )}

      <div id="test" className="scroll-mt-24">
        <Section title={codes.length ? 'Ottieni nuovi Boost' : 'Inizia da un test'}>
          <p className="text-sm text-fg/80">Supera un test per ottenere un Boost. Potrai richiedere un colloquio alle aziende che lo accettano.</p>
          {loading && <p className="text-sm text-fg/70">Caricamento…</p>}
          <CardRow>
            {jobs.filter(j => !j.preview && !j.opening && (!j.matching_codes.length || j.photo === -1)).map((j, i) =>
              <JobCard key={j.id} job={j} index={i} onApply={setSel} tested={!!tests[j.id]} />)}
          </CardRow>
        </Section>
      </div>
      <Section title="Scopri annunci" light>
        <Link to="/app/colloqui" aria-label="Vai ai colloqui">
          <FutureBanner wide />
        </Link>
      </Section>
      {sel && <ApplySheet job={sel} onClose={() => setSel(null)} />}
    </div>
  )
}

// Accesso e registrazione unici per candidati e aziende (l'admin entra da /login).
// ?tipo=azienda apre direttamente la registrazione aziendale (bottone "Sono un'azienda" della landing).
function Register() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [mode, setMode] = useState<'reg' | 'login'>(params.get('tipo') === 'azienda' ? 'reg' : 'login')
  const [kind, setKind] = useState<'candidate' | 'company'>(params.get('tipo') === 'azienda' ? 'company' : 'candidate')
  const company = kind === 'company'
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
      if (reg && !company) {
        if (full_name.length < 2) throw Error('Inserisci nome e cognome')
        if (new TextEncoder().encode(password).length > 72) throw Error('Usa una password di massimo 72 byte')
        const check = await supabase.from('candidate_profiles').select('id').limit(1)
        if (check.error && check.error.code !== '42501') throw Error('Registrazione in attesa della migrazione 006 su Supabase.')
      }
      const {data, error} = reg
        ? await supabase.auth.signUp({email, password, options: company
            ? { emailRedirectTo: location.origin + '/azienda' }
            : { data: { account_type: 'candidate', full_name }, emailRedirectTo: location.origin + '/app' }})
        : await supabase.auth.signInWithPassword({email, password})
      if (error) throw error
      if (!data.session) setInfo('Controlla la posta per confermare il tuo indirizzo e poi accedi.')
      // smista per tipo di account: admin → pannello, azienda → iscrizione/dashboard, candidato resta qui
      else if (data.user?.app_metadata?.role === 'admin') navigate('/admin')
      else if (data.user?.user_metadata.account_type !== 'candidate') navigate('/azienda')
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-[20px] bg-white p-5 text-ink">
      <div className="flex gap-2">{(['reg','login'] as const).map(m =>
        <button key={m} type="button" disabled={busy} onClick={() => {setMode(m); setErr(''); setInfo('')}} aria-pressed={mode === m}
          className={'h-10 flex-1 rounded-full font-bold ' + (mode === m ? 'bg-ink text-white' : 'bg-black/5 text-ink')}>
          {m === 'reg' ? 'Registrati' : 'Accedi'}
        </button>)}</div>
      {reg && <div className="flex gap-2 text-sm">{(['candidate','company'] as const).map(k =>
        <button key={k} type="button" disabled={busy} onClick={() => {setKind(k); setErr('')}} aria-pressed={kind === k}
          className={'h-8 flex-1 rounded-full border font-semibold ' + (kind === k ? 'border-brand bg-brand text-white' : 'border-black/15 text-ink')}>
          {k === 'candidate' ? 'Sono un candidato' : 'Sono un’azienda'}
        </button>)}</div>}
      {reg && !company && <label className="block text-sm font-semibold">Nome e cognome
        <input required name="name" minLength={2} maxLength={80} className={field} autoComplete="name" /></label>}
      <label className="block text-sm font-semibold">Email
        <input type="email" name="email" required maxLength={200} className={field} autoComplete="email" /></label>
      <label className="block text-sm font-semibold">{reg ? 'Password (almeno 12 caratteri)' : 'Password'}
        <input type="password" name="password" required minLength={reg ? 12 : 1} className={field} autoComplete={reg ? 'new-password' : 'current-password'} /></label>
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      {info && <p role="status">{info}</p>}
      <button disabled={busy} className="h-11 w-full rounded-full bg-lime font-bold text-ink">{busy ? 'Attendi…' : reg ? (company ? 'Crea account azienda' : 'Crea profilo') : 'Accedi'}</button>
    </form>
  )
}
