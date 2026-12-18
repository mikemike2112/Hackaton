import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import type { Company, Plan } from '../../../shared/types'
import { createCompany, getMyCompany } from '../api/client'
import ThemeToggle from '../components/ThemeToggle'
import { supabase } from '../lib/supabase'

const PLANS: { value: Plan; label: string }[] = [
  { value: 'standard', label: 'Standard – quiz a scelta multipla e vero/falso' },
  { value: 'platform', label: 'Platform – builder completo con video' },
  { value: 'platform_pack', label: 'Platform + Pack – anche i pacchetti del catalogo' },
]

const input = 'w-full rounded border border-green-300 px-3 py-2'
const button = 'rounded bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800 disabled:opacity-50'
const link = 'text-leaf underline'

type Step = 'loading' | 'auth' | 'company' | 'status'

export default function Login() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [step, setStep] = useState<Step>(supabase ? 'loading' : 'auth')
  const [mode, setMode] = useState<'login' | 'signup'>(params.get('mode') === 'signup' ? 'signup' : 'login')
  const [company, setCompany] = useState<Company | null>(null)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  // Decide il passo dallo stato reale: sessione → azienda → stato azienda
  const refresh = useCallback(async () => {
    if (!supabase) return // non configurato: step 'auth' mostra cosa manca
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return setStep('auth')
    if (session.user.app_metadata?.role === 'admin') return navigate('/admin', { replace: true })
    if (session.user.user_metadata.account_type === 'candidate') return navigate('/app', { replace: true })
    try {
      const c = await getMyCompany()
      if (c.status === 'active') return navigate('/dashboard', { replace: true })
      setCompany(c)
      setStep('status')
    } catch (e) {
      if ((e as { status?: number }).status === 404) return setStep('company')
      setError((e as Error).message)
      setStep('auth')
    }
  }, [navigate])

  useEffect(() => { void refresh() }, [refresh])

  // Wrapper comune: disabilita i pulsanti e mostra l'errore
  const run = (fn: (form: HTMLFormElement) => Promise<void>) => async (e?: FormEvent<HTMLFormElement>) => {
    e?.preventDefault()
    const form = e?.currentTarget as HTMLFormElement // letto prima di await: poi React lo azzera
    setError('')
    setInfo('')
    setBusy(true)
    try { await fn(form) } catch (err) { setError((err as Error).message) } finally { setBusy(false) }
  }

  const onAuth = run(async (form) => {
    if (!supabase) return
    const f = new FormData(form)
    const credentials = { email: String(f.get('email')).trim(), password: String(f.get('password')) }
    const { data, error } = mode === 'login'
      ? await supabase.auth.signInWithPassword(credentials)
      : await supabase.auth.signUp(credentials)
    if (error) throw error
    // "Confirm email" è disattivato (D17); se venisse riattivato non c'è sessione
    if (!data.session) return setInfo('Controlla la mail per confermare la registrazione, poi accedi.')
    await refresh()
  })

  const onCompany = run(async (form) => {
    const f = new FormData(form)
    try {
      const c = await createCompany({
        name: String(f.get('name')).trim(),
        vat: String(f.get('vat')).trim(),
        ateco: String(f.get('ateco')).trim(),
        plan: f.get('plan') as Plan,
      })
      if (c.status === 'active') return navigate('/dashboard', { replace: true })
      setCompany(c)
      setStep('status')
    } catch (e) {
      // 403 = rifiutata dallo screening: l'azienda è salvata (D18), la rileggo col motivo
      if ((e as { status?: number }).status === 403) return refresh()
      throw e
    }
  })

  const onLogout = run(async () => {
    await supabase?.auth.signOut()
    setCompany(null)
    setStep('auth')
  })

  return (
    <main className="mx-auto max-w-md space-y-6 p-8">
      <header>
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-leaf"><Link to="/">CLAUDERS</Link></h1>
          <ThemeToggle />
        </div>
        <p className="text-green-900/70">Area aziende · selezione del personale, alimentata dal sole.</p>
      </header>

      {step === 'loading' && <p className="text-green-900/70">Caricamento…</p>}

      {step === 'auth' && !supabase && (
        <section className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-4">
          <p>Supabase non configurato: nel <code>.env</code> servono <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> (le passa il coordinatore), poi riavvia il frontend.</p>
        </section>
      )}

      {step === 'auth' && supabase && (
        <form onSubmit={onAuth} className="space-y-3">
          <h2 className="text-xl font-semibold">{mode === 'login' ? 'Accedi' : 'Crea un account'}</h2>
          <input name="email" type="email" required autoComplete="email" placeholder="Email" className={input} />
          <input name="password" type="password" required minLength={6} placeholder="Password (min. 6 caratteri)"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className={input} />
          <button className={button} disabled={busy}>{mode === 'login' ? 'Accedi' : 'Registrati'}</button>
          <p className="text-sm">
            {mode === 'login' ? 'Non hai un account? ' : 'Hai già un account? '}
            <button type="button" className={link} onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError('') }}>
              {mode === 'login' ? 'Registrati' : 'Accedi'}
            </button>
          </p>
        </form>
      )}

      {step === 'company' && (
        <form onSubmit={onCompany} className="space-y-3">
          <h2 className="text-xl font-semibold">Iscrivi la tua azienda</h2>
          <p className="text-sm text-green-900/70">
            Accettiamo solo aziende compatibili con criteri ESG: i settori ad alto impatto (codice ATECO) non sono ammessi.
          </p>
          <input name="name" required placeholder="Ragione sociale" className={input} />
          {/* Pattern identici al backend (LINEUP: regole di validazione) */}
          <input name="vat" required pattern="\d{11}" inputMode="numeric" maxLength={11}
            title="11 cifre" placeholder="Partita IVA (11 cifre)" className={input} />
          <input name="ateco" required pattern="\d{2}(\.\d{1,2}){0,2}"
            title="Formato NN, NN.N, NN.NN o NN.NN.NN (es. 93.13)" placeholder="Codice ATECO (es. 93.13)" className={input} />
          <select name="plan" defaultValue="platform_pack" className={input}>
            {PLANS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
          <button className={button} disabled={busy}>Iscrivi azienda</button>
        </form>
      )}

      {step === 'status' && company?.status === 'rejected' && (
        <section className="space-y-2 rounded-lg border border-red-300 bg-red-50 p-4">
          <h2 className="text-xl font-semibold text-danger">Iscrizione rifiutata</h2>
          <p><b>{company.name}</b> non può usare la piattaforma.</p>
          {company.reject_reason && <p>Motivo: {company.reject_reason}</p>}
        </section>
      )}

      {step === 'status' && company?.status === 'pending_review' && (
        <section className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-4">
          <h2 className="text-xl font-semibold text-amber-800">Iscrizione in revisione</h2>
          <p>Ogni nuova azienda viene verificata da un amministratore (screening ESG) prima di usare la piattaforma. <b>{company.name}</b> (ATECO {company.ateco}) è in attesa di approvazione: premi «Ricontrolla» per vedere se è stata approvata.</p>
          <button className={button} disabled={busy} onClick={() => run(refresh)()}>Ricontrolla</button>
        </section>
      )}

      {(step === 'company' || step === 'status') && (
        <button className={link} disabled={busy} onClick={() => onLogout()}>Esci</button>
      )}

      {info && <p className="text-leaf">{info}</p>}
      {error && <p className="text-danger">{error}</p>}
    </main>
  )
}
