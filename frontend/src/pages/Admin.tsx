import { useEffect, useRef, useState } from 'react'
import type { Company, CompanyStatus } from '../../../shared/types'
import { adminListCompanies, adminSetCompanyStatus } from '../api/client'
import EnergyPanel from '../components/EnergyPanel'
import ThemeToggle from '../components/ThemeToggle'
import { supabase } from '../lib/supabase'

const button = 'rounded px-3 py-1 text-sm font-semibold text-white disabled:opacity-50'
const PLAN_LABEL = { standard: 'Standard', platform: 'Platform', platform_pack: 'Platform + Pack' }
const STATUS_LABEL: Record<CompanyStatus, string> = { pending_review: 'In revisione', active: 'Attive', rejected: 'Rifiutate' }

export default function Admin() {
  const [status, setStatus] = useState<CompanyStatus>('pending_review')
  const [companies, setCompanies] = useState<Company[] | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  const [tick, setTick] = useState(0) // ricarica manuale
  const [q, setQ] = useState('')
  // ricerca lato client su nome, P.IVA, ATECO; l'ordine di ingresso arriva già dal backend
  const needle = q.trim().toLowerCase()
  const shown = companies?.filter((c) => !needle || [c.name, c.vat, c.ateco].some((v) => v.toLowerCase().includes(needle))) ?? null

  useEffect(() => {
    let stale = false // cambio filtro veloce: ignora risposte vecchie
    const load = () => adminListCompanies(status)
      .then((c) => { if (!stale) { setCompanies(c); setError('') } })
      .catch((e: Error) => { if (!stale) setError(e.message) })
    load()
    // le nuove iscrizioni compaiono da sole. ponytail: polling ogni 10 s → realtime Supabase se serve subito
    const id = setInterval(load, 10_000)
    window.addEventListener('focus', load)
    return () => { stale = true; clearInterval(id); window.removeEventListener('focus', load) }
  }, [status, tick])

  const decide = async (c: Company, next: CompanyStatus) => {
    let reason: string | undefined
    if (next === 'rejected') {
      // ponytail: prompt nativo per il motivo → modale se serve un testo più lungo
      const r = prompt(`Motivo del rifiuto di ${c.name} (facoltativo)`)
      if (r === null) return
      reason = r.trim() || undefined
    }
    setError('')
    setBusy(c.id)
    try {
      await adminSetCompanyStatus(c.id, next, reason)
      setCompanies((prev) => prev?.filter((x) => x.id !== c.id) ?? null)
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    } finally {
      setBusy('')
    }
  }

  // popup di conferma della disattivazione: <dialog> nativo (focus, Esc e sfondo li gestisce il browser)
  const disableDialog = useRef<HTMLDialogElement>(null)
  const [toDisable, setToDisable] = useState<Company | null>(null)
  const askDisable = (c: Company) => { setError(''); setToDisable(c); disableDialog.current?.showModal() }
  const onDisable = async () => {
    if (toDisable && await decide(toDisable, 'pending_review')) disableDialog.current?.close()
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-leaf">Revisione aziende</h1>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          {supabase && <button className="text-leaf underline" onClick={() => supabase?.auth.signOut()}>Esci</button>}
        </div>
      </header>

      <EnergyPanel />

      <label className="flex items-center gap-2 text-green-900">
        Stato
        <select className="rounded border border-green-300 px-3 py-2" value={status}
          onChange={(e) => { setCompanies(null); setStatus(e.target.value as CompanyStatus) }}>
          {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button type="button" className="rounded border border-green-300 px-3 py-2 text-sm" onClick={() => setTick((t) => t + 1)}>Aggiorna</button>
        <span className="text-xs text-green-900/60">si aggiorna da sola ogni 10 s</span>
      </label>

      <input type="search" className="w-full rounded border border-green-300 px-3 py-2" placeholder="Cerca per nome, P.IVA o ATECO…"
        aria-label="Cerca azienda" value={q} onChange={(e) => setQ(e.target.value)} />

      {error && <p role="alert" className="text-danger">{error}</p>}

      {shown === null ? <p className="text-green-900/70">Caricamento…</p>
        : shown.length === 0 ? <p className="text-green-900/70">{needle ? 'Nessuna azienda corrisponde alla ricerca.' : 'Nessuna azienda in questo stato.'}</p>
        : (
          <div className="overflow-x-auto"><table className="w-full rounded-lg border border-green-200 bg-panel text-left text-sm">
            <thead className="bg-green-50 text-green-900">
              <tr>
                <th className="p-2">Nome</th><th className="p-2">P.IVA</th><th className="p-2">ATECO</th><th className="p-2">Piano</th>
                {status === 'rejected' && <th className="p-2">Motivo</th>}
                {status !== 'rejected' && <th className="p-2"><span className="sr-only">Azioni</span></th>}
              </tr>
            </thead>
            <tbody>
              {shown.map((c) => (
                <tr key={c.id} className="border-t border-green-100">
                  <td className="p-2 font-medium">{c.name}</td>
                  <td className="p-2">{c.vat}</td>
                  <td className="p-2">{c.ateco}</td>
                  <td className="p-2">{PLAN_LABEL[c.plan]}</td>
                  {status === 'rejected' && <td className="p-2">{c.reject_reason ?? '—'}</td>}
                  {status === 'pending_review' && (
                    <td className="space-x-2 whitespace-nowrap p-2 text-right">
                      <button className={`${button} bg-green-700 hover:bg-green-800`} disabled={busy === c.id}
                        onClick={() => decide(c, 'active')}>Approva</button>
                      <button className={`${button} bg-red-700 hover:bg-red-800`} disabled={busy === c.id}
                        onClick={() => decide(c, 'rejected')}>Rifiuta</button>
                    </td>
                  )}
                  {status === 'active' && (
                    <td className="whitespace-nowrap p-2 text-right">
                      <button className={`${button} bg-red-700 hover:bg-red-800`} disabled={busy === c.id}
                        onClick={() => askDisable(c)}>Disattiva</button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table></div>
        )}

      <dialog ref={disableDialog} aria-labelledby="disable-title" onClose={() => setToDisable(null)}
        className="m-auto w-[min(92vw,28rem)] rounded-xl border border-red-300 bg-panel p-0 shadow-xl backdrop:bg-black/50">
        <div className="space-y-4 p-6">
          <h2 id="disable-title" className="text-xl font-bold text-danger">Disattivare l'azienda?</h2>
          <p><b>{toDisable?.name}</b> <span className="text-sm text-green-900/70">· P.IVA {toDisable?.vat}</span></p>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Torna nella lista «In revisione».</li>
            <li>I suoi annunci spariscono e non può creare posizioni né inviti.</li>
            <li>Si riattiva quando vuoi con «Approva».</li>
          </ul>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="rounded border border-green-300 px-4 py-2" disabled={busy === toDisable?.id}
              onClick={() => disableDialog.current?.close()}>Annulla</button>
            <button type="button" className="rounded bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800 disabled:opacity-50"
              disabled={busy === toDisable?.id} onClick={onDisable}>{busy && busy === toDisable?.id ? 'Disattivazione…' : 'Disattiva'}</button>
          </div>
        </div>
      </dialog>
    </main>
  )
}
