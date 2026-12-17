import { useState, type FormEvent } from 'react'
import type { Job } from '../../../../shared/types'
import { requestInterview } from '../../api/client'
import { getEmail, setEmail } from '../../lib/wallet'
import { input } from '../../components/app/ui'
import { useApp } from './AppLayout'

// Bottom sheet "Candidati": sceglie il boost, l'email e manda la richiesta di colloquio.
export default function ApplySheet({ job, onClose }: { job: Job; onClose: () => void }) {
  const { boosts, reload } = useApp()
  const [code, setCode] = useState(job.matching_codes[0] ?? '')
  const [email, setMail] = useState(getEmail())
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
      setEmail(email.trim())
      await requestInterview({ position_id: job.id, cert_code: code, email: email.trim(), message: message.trim() || undefined })
      setDone(true)
      reload()
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 md:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`Candidati a ${job.title}`} onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-[430px] space-y-4 overflow-y-auto rounded-t-[28px] bg-white scheme-light p-6 text-ink md:max-w-lg md:rounded-[28px]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold">{job.title}</h2>
            <p className="text-sm font-light">{job.company_name}{job.city ? ` · ${job.city}` : ''}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Chiudi" className="text-2xl leading-none">×</button>
        </div>
        {done ? (
          <>
            <p role="status" className="rounded-xl bg-lime/40 p-3 text-sm font-semibold">Richiesta inviata! L’azienda ti risponderà via email.</p>
            <button onClick={onClose} className="h-11 w-full rounded-full bg-brand font-bold text-white">Chiudi</button>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-3">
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
              <input type="email" required value={email} onChange={(e) => setMail(e.target.value)} className={`${input} mt-1 bg-black/5!`} autoComplete="email" />
            </label>
            <label className="block text-sm font-semibold">Messaggio (facoltativo)
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} rows={3}
                className="mt-1 w-full rounded-2xl bg-black/5 px-4 py-3 text-base font-normal outline-none focus:ring-2 focus:ring-brand" />
            </label>
            {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
            <button disabled={busy || !code} className="h-11 w-full rounded-full bg-brand font-bold text-white disabled:opacity-50">Invia richiesta</button>
          </form>
        )}
      </div>
    </div>
  )
}
