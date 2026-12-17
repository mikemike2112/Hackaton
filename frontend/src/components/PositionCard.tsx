import { useState, type FormEvent } from 'react'
import type { Position, ResultRow, Test } from '../../../shared/types'
import { createInvites, getResults } from '../api/client'

const button = 'rounded bg-green-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50'
const ghost = 'rounded border border-green-300 px-2 py-1 text-sm text-green-800 hover:bg-green-50'

const mmss = (ms: number) => {
  const s = Math.round(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// Una posizione: inviti + classifica. I risultati si caricano alla prima apertura.
export default function PositionCard({ position, test }: { position: Position; test?: Test }) {
  const [results, setResults] = useState<ResultRow[] | null>(null)
  const [links, setLinks] = useState<{ email: string; link: string }[]>([])
  const [copied, setCopied] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const loadResults = () => getResults(position.id).then(setResults).catch((e: Error) => setError(e.message))

  const onInvite = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    // Separatori: virgola, punto e virgola, spazi, a capo. Duplicati tolti. Il formato email lo valida il backend.
    const emails = [...new Set(String(new FormData(form).get('emails')).split(/[\s,;]+/).filter(Boolean))]
    if (!emails.length) return setError("Inserisci almeno un'email")
    if (emails.length > 50) return setError('Massimo 50 email per volta')
    setError('')
    setBusy(true)
    try {
      setLinks(await createInvites(position.id, { emails }))
      form.reset()
      loadResults()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      setTimeout(() => setCopied(''), 1500)
    } catch {
      setError('Copia non riuscita: seleziona il link a mano')
    }
  }

  const co2Total = results?.reduce((s, r) => s + (r.co2_g ?? 0), 0) ?? 0

  return (
    <details className="rounded-lg border border-green-200 bg-white"
      onToggle={(e) => { if (e.currentTarget.open && !results) loadResults() }}>
      <summary className="cursor-pointer p-3 font-semibold">
        {position.title}
        <span className="font-normal text-green-900/60"> · {test?.title ?? 'test'}</span>
      </summary>

      <div className="space-y-5 border-t border-green-100 p-3">
        <form onSubmit={onInvite} className="space-y-2">
          <label htmlFor={`emails-${position.id}`} className="block text-sm font-semibold">Invita candidati</label>
          <textarea id={`emails-${position.id}`} name="emails" rows={2} required
            placeholder="anna@example.com, luca@example.com"
            className="w-full rounded border border-green-300 px-3 py-2 text-sm" />
          <button className={button} disabled={busy}>Genera link</button>
        </form>

        {links.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Link d'invito (validi 72 h)</h3>
              <button type="button" className={ghost}
                onClick={() => copy(links.map((l) => `${l.email}\t${l.link}`).join('\n'), 'all')}>
                {copied === 'all' ? 'Copiati' : 'Copia tutti'}
              </button>
            </div>
            <ul className="space-y-1">
              {links.map((l) => (
                <li key={l.link} className="flex items-center gap-2 text-sm">
                  <span className="w-44 truncate" title={l.email}>{l.email}</span>
                  <input readOnly value={l.link} aria-label={`Link per ${l.email}`}
                    onFocus={(e) => e.currentTarget.select()}
                    className="min-w-0 flex-1 rounded border border-green-200 bg-green-50 px-2 py-1 font-mono text-xs" />
                  <button type="button" className={ghost} onClick={() => copy(l.link, l.link)}>
                    {copied === l.link ? 'Copiato' : 'Copia'}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Classifica</h3>
            <button type="button" className={ghost} onClick={() => loadResults()}>Aggiorna</button>
          </div>
          {!results && !error && <p className="text-sm text-green-900/60">Caricamento…</p>}
          {results?.length === 0 && <p className="text-sm text-green-900/60">Nessun candidato invitato.</p>}
          {!!results?.length && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-green-900/60">
                  <tr><th className="py-1">#</th><th>Candidato</th><th>Punteggio</th><th>Tempo</th><th>Cambi scheda</th><th>CO₂</th><th>Certificato</th></tr>
                </thead>
                <tbody>
                  {results.map((r, i) => (
                    <tr key={r.email + i} className="border-t border-green-100">
                      <td className="py-1">{r.score === null ? '–' : i + 1}</td>
                      <td>
                        {r.candidate_name
                          ? <><span className="font-semibold">{r.candidate_name}</span><br /><span className="text-xs text-green-900/60">{r.email}</span></>
                          : r.email}
                      </td>
                      <td>
                        {r.score === null
                          ? <span className="text-green-900/50">{r.submitted_at ? '–' : 'in attesa'}</span>
                          : <span className={test && r.score >= test.pass_score ? 'font-semibold text-green-700' : 'text-red-600'}>{r.score}%</span>}
                      </td>
                      <td>{r.duration_ms === null ? '–' : mmss(r.duration_ms)}</td>
                      <td className={r.tab_switches > 2 ? 'font-semibold text-amber-700' : ''}>{r.tab_switches}</td>
                      <td>{r.co2_g === null ? '–' : `${r.co2_g.toFixed(2)} g`}</td>
                      <td>
                        {r.cert_code
                          ? <a className="text-green-700 underline" href={`/cert/${encodeURIComponent(r.cert_code)}`} target="_blank" rel="noopener noreferrer">Certificato</a>
                          : '–'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-green-900/60">
                {test && `Soglia di superamento: ${test.pass_score}%. `}CO₂ totale della posizione: {co2Total.toFixed(2)} g
              </p>
            </div>
          )}
        </section>

        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </details>
  )
}
