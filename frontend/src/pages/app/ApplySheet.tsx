import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Job } from '../../../../shared/types'
import { applyToJob, requestInterview } from '../../api/client'
import { addTest, getEmail, getName, getTests } from '../../lib/wallet'
import { input } from '../../components/app/ui'
import { useApp } from './useApp'

type P = { job: Job; onClose: () => void }

// Con un boost accettato → richiesta di colloquio diretta; senza → si candida facendo il test dell'azienda.
export default function ApplySheet(p: P) {
  const { profile } = useApp()
  if (!profile) return <Shell {...p}><Link className="font-bold text-brand" to="/app" onClick={() => {p.onClose(); window.scrollTo(0,0)}}>Accedi o registrati per candidarti</Link></Shell>
  return p.job.matching_codes.length ? <BoostApply {...p} /> : <TestApply {...p} />
}

function Shell({ job, onClose, children }: P & { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 md:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`Candidati a ${job.title}`} onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-[430px] space-y-4 overflow-y-auto rounded-t-[28px] bg-white scheme-light p-6 text-ink md:max-w-lg md:rounded-[28px]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold">{job.opening && job.opening.brand + " · "}{job.title}</h2>
            <p className="text-sm font-light">{job.company_name}{job.city ? ` · ${job.city}` : ''}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Chiudi" className="text-2xl leading-none">×</button>
        </div>
        {children}
      </div>
    </div>
  )
}

const field = `${input} mt-1 bg-black/5!`

function TestApply({ job, onClose }: P) {
  const nav = useNavigate()
  const open = getTests()[job.id]
  const name = getName()
  const email = getEmail()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (open) return nav(`/t/${open}`)
    if (name.trim().length < 2) return setErr('Inserisci nome e cognome')
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr('Inserisci un’email valida')
    setBusy(true)
    setErr('')
    try {
      const { token } = await applyToJob(job.id)
      addTest(job.id, token)
      nav(`/t/${token}`)
    } catch (e) { setErr((e as Error).message); setBusy(false) }
  }

  return (
    <Shell job={job} onClose={onClose}>
      <p className="text-sm">
        Il risultato del test {job.sector ? <b>{job.sector}</b> : null} sarà visibile a {job.company_name}.
        Se lo superi ottieni un <b>Boost</b> da usare per i colloqui di altre aziende che lo accettano.
      </p>
      {job.requirements && <p className="text-sm font-light"><b className="font-semibold">Richiede:</b> {job.requirements}</p>}
      <form onSubmit={submit} className="space-y-3">
        {!open && (
          <>
            <label className="block text-sm font-semibold">Nome e cognome
              <input required minLength={2} maxLength={80} value={name} readOnly className={field} autoComplete="name" />
            </label>
            <label className="block text-sm font-semibold">Email
              <input type="email" required maxLength={200} value={email} readOnly className={field} autoComplete="email" />
            </label>
          </>
        )}
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <button disabled={busy} className="h-11 w-full rounded-full bg-brand font-bold text-white disabled:opacity-50">
          {open ? 'Riprendi il test' : 'Vai al test'}
        </button>
        <p className="text-center text-sm text-ink/60">Il timer parte solo quando premi «Inizia» nella pagina del test.</p>
      </form>
    </Shell>
  )
}

// Bottom sheet "Candidati": sceglie il boost, l'email e manda la richiesta di colloquio.
function BoostApply({ job, onClose }: P) {
  const { boosts, reload } = useApp()
  const [code, setCode] = useState(job.matching_codes[0] ?? '')
  const email = getEmail()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr('Inserisci un’email valida')
    setBusy(true)
    setErr('')
    try {
      await requestInterview({ position_id: job.id, cert_code: code, email: email.trim(), message: message.trim() || undefined })
      setDone(true)
      reload()
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <Shell job={job} onClose={onClose}>
        {done ? (
          <>
            <p role="status" className="rounded-xl bg-lime/40 p-3 text-sm font-semibold">{job.opening ? 'Richiesta registrata per questa posizione dimostrativa.' : 'Richiesta inviata! L’azienda ti risponderà via email.'}</p>
            <button onClick={onClose} className="h-11 w-full rounded-full bg-brand font-bold text-white">Chiudi</button>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            {job.opening && <p className="text-sm">Posizione dimostrativa. La richiesta verrà registrata nel profilo.</p>}
            {job.matching_codes.length > 1 && (
              <fieldset className="space-y-1">
                <legend className="text-sm font-semibold">Con quale Boost ti candidi?</legend>
                {job.matching_codes.map((c) => (
                  <label key={c} className="flex items-center gap-2 text-sm">
                    <input type="radio" name="code" checked={code === c} onChange={() => setCode(c)} />
                    {boosts.find((b) => b.code === c)?.title ?? c}
                  </label>
                ))}
              </fieldset>
            )}
            <label className="block text-sm font-semibold">Email
              <input type="email" required value={email} readOnly className={field} autoComplete="email" />
            </label>
            <label className="block text-sm font-semibold">Messaggio (facoltativo)
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} rows={3}
                className="mt-1 w-full rounded-2xl bg-black/5 px-4 py-3 text-base font-normal outline-none focus:ring-2 focus:ring-brand" />
            </label>
            {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
            <button disabled={busy || !code} className="h-11 w-full rounded-full bg-brand font-bold text-white disabled:opacity-50">Invia richiesta</button>
          </form>
        )}
    </Shell>
  )
}
