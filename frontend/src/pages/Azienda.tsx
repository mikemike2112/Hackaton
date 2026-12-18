import { planLabel } from '../lib/pricing'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Company, Plan } from '../../../shared/types'
import { createCompany, getMyCompany } from '../api/client'
import ThemeToggle from '../components/ThemeToggle'
import { input as pill } from '../components/app/ui'
import { supabase } from '../lib/supabase'

// stesso stile del form candidato (pages/app/Home.tsx → Register)
const input = pill + ' mt-1 bg-black/5!'
const button = 'h-11 w-full rounded-full bg-lime font-bold text-ink disabled:opacity-50'
const card = 'space-y-3 rounded-[20px] bg-white scheme-light p-5 text-ink'
const label = 'block text-sm font-semibold'
const link = 'font-semibold underline'

type Step = 'loading' | 'auth' | 'company' | 'status'

// Iscrizione dell'azienda dopo l'accesso (fatto in /app): dati azienda + screening ATECO, poi stato della revisione.
export default function Azienda() {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>(supabase ? 'loading' : 'auth')
  const [company, setCompany] = useState<Company | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Decide il passo dallo stato reale: sessione → azienda → stato azienda
  const refresh = useCallback(async () => {
    if (!supabase) return // non configurato: step 'auth' mostra cosa manca
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return navigate('/app', { replace: true }) // accesso e registrazione stanno in /app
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
      setStep('status')
    }
  }, [navigate])

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_OUT') {
        void refresh().catch(e => { setError(e.message); setStep('status') })
      }
    })
    return () => data.subscription.unsubscribe()
  }, [refresh])

  // Wrapper comune: disabilita i pulsanti e mostra l'errore
  const run = (fn: (form: HTMLFormElement) => Promise<void>) => async (e?: FormEvent<HTMLFormElement>) => {
    e?.preventDefault()
    const form = e?.currentTarget as HTMLFormElement // letto prima di await: poi React lo azzera
    setError('')
    setBusy(true)
    try { await fn(form) } catch (err) { setError((err as Error).message) } finally { setBusy(false) }
  }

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
    navigate('/app', { replace: true })
  })

  return (
    <div className="wallpaper min-h-screen text-fg">
    <main className="mx-auto max-w-[430px] space-y-6 px-5 pb-16 pt-8 md:max-w-lg md:pt-12">
      <header className="flex items-start justify-between gap-4">
        <div>
          <Link to="/" className="display text-[32px] leading-none">CLAUDERS</Link>
          <p className="display-reg mt-2 text-base">Area aziende</p>
          <p className="text-sm text-fg/70">Test pratici e selezione del personale.</p>
        </div>
        <ThemeToggle />
      </header>

      {step === 'loading' && <p className="text-fg/70">Caricamento…</p>}

      {step === 'auth' && !supabase && (
        <section className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-4">
          <p>Supabase non configurato: nel <code>.env</code> servono <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> (le passa il coordinatore), poi riavvia il frontend.</p>
        </section>
      )}

      {step === 'company' && (
        <form onSubmit={onCompany} className={card}>
          <h2 className="text-xl font-semibold">Iscrivi la tua azienda</h2>
          <p className="text-sm text-ink/70">
            Accettiamo solo aziende compatibili con criteri ESG: i settori ad alto impatto (codice ATECO) non sono ammessi.
          </p>
          <label className={label}>Ragione sociale
            <input name="name" required className={input} /></label>
          {/* Pattern identici al backend (LINEUP: regole di validazione) */}
          <label className={label}>Partita IVA
            <input name="vat" required pattern="\d{11}" inputMode="numeric" maxLength={11}
              title="11 cifre" placeholder="11 cifre" className={input} /></label>
          <label className={label}>Codice ATECO
            <input name="ateco" required pattern="\d{2}(\.\d{1,2}){0,2}"
              title="Formato NN, NN.N, NN.NN o NN.NN.NN (es. 93.13)" placeholder="es. 93.13" className={input} /></label>
          <label className={label}>Piano
            <select name="plan" defaultValue="standard" className={input}>
              <option value="standard">{planLabel('standard')}</option>
              <option value="pro">{planLabel('pro')}</option>
            </select></label>
          <p className="text-sm">Prezzi per azienda, IVA esclusa. La demo non prevede addebiti.</p>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button className={button} disabled={busy}>Iscrivi azienda</button>
        </form>
      )}

      {step === 'status' && company?.status === 'rejected' && (
        <section className={card}>
          <h2 className="text-xl font-semibold text-red-600">Iscrizione rifiutata</h2>
          <p><b>{company.name}</b> non può usare la piattaforma.</p>
          {company.reject_reason && <p>Motivo: {company.reject_reason}</p>}
        </section>
      )}

      {step === 'status' && company?.status === 'pending_review' && (
        <section className={card}>
          <h2 className="text-xl font-semibold">Iscrizione in revisione</h2>
          <p>Dopo lo screening ATECO, un amministratore verifica l’iscrizione. <b>{company.name}</b> (ATECO {company.ateco}) è in attesa di approvazione: premi «Ricontrolla» per vedere se è stata approvata.</p>
          <button className={button} disabled={busy} onClick={() => run(refresh)()}>Ricontrolla</button>
        </section>
      )}

      {(step === 'company' || step === 'status') && (
        <button className={link} disabled={busy} onClick={() => onLogout()}>Esci</button>
      )}

      {step !== 'company' && error && <p role="alert" className="text-danger">{error}</p>}
    </main>
    </div>
  )
}
