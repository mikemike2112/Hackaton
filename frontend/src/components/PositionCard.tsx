import { useState, type FormEvent } from 'react'
import type { InterviewRequest, Position, ResultRow, Test } from '../../../shared/types'
import { createInvites, getPositionRequests, getResults, setRequestStatus } from '../api/client'
import { mmss } from '../lib/format'

const button = 'rounded bg-green-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50'
const ghost = 'rounded border border-green-300 px-2 py-1 text-sm text-leaf hover:bg-green-50'


// Una posizione: inviti + classifica. I risultati si caricano alla prima apertura.
export default function PositionCard({ position, test, catalog = [] }: { position: Position; test?: Test; catalog?: Test[] }) {
  const [results, setResults] = useState<ResultRow[] | null>(null)
  const [links, setLinks] = useState<{ email: string; link: string }[]>([])
  const [requests, setRequests] = useState<InterviewRequest[] | null>(null)
  const [copied, setCopied] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const loadResults = () => getResults(position.id).then(setResults).catch((e: Error) => setError(e.message))

  const loadRequests = () => getPositionRequests(position.id).then(setRequests).catch((e: Error) => setError(e.message))
  const decide = async (id: string, status: 'accepted' | 'declined') => {
    try {
      const r = await setRequestStatus(id, status)
      setRequests((prev) => prev?.map((x) => (x.id === id ? { ...x, status: r.status } : x)) ?? null)
    } catch (e) { setError((e as Error).message) }
  }

  const onInvite = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const count = Number(new FormData(e.currentTarget).get('count'))
    if (!Number.isInteger(count) || count < 1 || count > 50) return setError('Da 1 a 50 link per volta')
    setError('')
    setBusy(true)
    try {
      // il link usa l'indirizzo da cui è aperta la dashboard: aperta da http://<ip-del-PC>:5173, funziona anche su altri dispositivi
      const origin = window.location.origin
      setLinks((await createInvites(position.id, { count })).map((l) => ({ ...l, link: l.link.replace(/^https?:\/\/[^/]+/, origin) })))
      loadResults()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const copy = async (text: string, key: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text)
      else {
        // http://<ip-del-PC> non è un contesto sicuro: niente Clipboard API.
        // ponytail: execCommand è deprecato ma è l'unica via senza HTTPS → con mkcert/HTTPS resta solo il ramo sopra
        const ta = Object.assign(document.createElement('textarea'), { value: text, readOnly: true })
        ta.style.cssText = 'position:fixed;opacity:0'
        document.body.appendChild(ta)
        ta.select()
        const ok = document.execCommand('copy')
        ta.remove()
        if (!ok) throw new Error('copy')
      }
      setCopied(key)
      setTimeout(() => setCopied(''), 1500)
    } catch {
      setError('Copia non riuscita: seleziona il link a mano')
    }
  }

  const co2Total = results?.reduce((s, r) => s + (r.co2_g ?? 0), 0) ?? 0

  return (
    <details className="rounded-lg border border-green-200 bg-panel"
      onToggle={(e) => { if (e.currentTarget.open && !results) { loadResults(); loadRequests() } }}>
      <summary className="cursor-pointer p-3 font-semibold">
        {position.title}
        <span className="font-normal text-green-900/60"> · {test?.title ?? 'test'}</span>
        {position.accepted_boosts?.length > 0 && (
          <span className="ml-2 inline-flex flex-wrap gap-1 align-middle">
            {position.accepted_boosts.map((id) => (
              <span key={id} className="rounded-full bg-lime px-2 py-0.5 text-xs font-semibold text-ink">{catalog.find((t) => t.id === id)?.title ?? 'Boost'}</span>
            ))}
          </span>
        )}
      </summary>

      <div className="space-y-5 border-t border-green-100 p-3">
        <form onSubmit={onInvite} className="space-y-2">
          <label htmlFor={`count-${position.id}`} className="block text-sm font-semibold">Invita candidati</label>
          <p className="text-xs text-green-900/60">Un link per candidato: lo mandi tu (email, chat…). Il nome lo scrive il candidato all'inizio del test.</p>
          <div className="flex items-center gap-2">
            <input id={`count-${position.id}`} name="count" type="number" min={1} max={50} defaultValue={1} required
              aria-label="Quanti link" className="w-20 rounded border border-green-300 px-3 py-2 text-sm" />
            <button className={button} disabled={busy}>Genera link</button>
          </div>
        </form>

        {links.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Link d'invito (validi 72 h)</h3>
              <button type="button" className={ghost}
                onClick={() => copy(links.map((l) => l.link).join('\n'), 'all')}>
                {copied === 'all' ? 'Copiati' : 'Copia tutti'}
              </button>
            </div>
            <ul className="space-y-1">
              {links.map((l, i) => (
                <li key={l.link} className="flex items-center gap-2 text-sm">
                  <span className="w-16 shrink-0">Link {i + 1}</span>
                  <input readOnly value={l.link} aria-label={`Link ${i + 1}`}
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
            <h3 className="text-sm font-semibold">Richieste di colloquio</h3>
            <button type="button" className={ghost} onClick={() => loadRequests()}>Aggiorna</button>
          </div>
          {requests?.length === 0 && <p className="text-sm text-green-900/60">Nessuna richiesta.</p>}
          <ul className="space-y-2">
            {requests?.map((r) => (
              <li key={r.id} className="rounded border border-green-100 p-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span><b>{r.candidate_name}</b> · Boost: {r.boost_title}</span>
                  <span className={r.status === 'accepted' ? 'font-semibold text-leaf' : r.status === 'declined' ? 'text-danger' : 'text-amber-700'}>
                    {{ pending: 'In attesa', accepted: 'Accettata', declined: 'Rifiutata' }[r.status]}
                  </span>
                </div>
                <p className="text-xs text-green-900/60">
                  <a className="underline" href={`mailto:${r.email}`}>{r.email}</a> · {new Date(r.created_at).toLocaleDateString('it-IT')} ·{' '}
                  <a className="underline" href={`/cert/${encodeURIComponent(r.cert_code)}`} target="_blank" rel="noopener noreferrer">certificato</a>
                </p>
                {r.message && <p className="mt-1 italic">“{r.message}”</p>}
                {r.status === 'pending' && (
                  <div className="mt-2 flex gap-2">
                    <button type="button" className={button} onClick={() => decide(r.id, 'accepted')}>Accetta</button>
                    <button type="button" className={ghost} onClick={() => decide(r.id, 'declined')}>Rifiuta</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Classifica</h3>
            <button type="button" className={ghost} onClick={() => loadResults()}>Aggiorna</button>
          </div>
          {!results && !error && <p className="text-sm text-green-900/60">Caricamento…</p>}
          {results?.length === 0 && <p className="text-sm text-green-900/60">Nessun candidato invitato.</p>}
          {!!results?.length && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm [&_td]:pr-3 [&_th]:pr-3">
                <thead className="text-green-900/60">
                  <tr><th className="py-1">#</th><th>Candidato</th><th>Punteggio</th><th>Tempo</th><th title="Quante volte il candidato ha lasciato la pagina del test mentre era in corso">Uscite dal test</th><th>CO₂</th><th>Certificato</th></tr>
                </thead>
                <tbody>
                  {results.map((r, i) => (
                    <tr key={r.email + i} className="border-t border-green-100">
                      <td className="py-1">{r.score === null ? '–' : i + 1}</td>
                      <td>
                        {r.candidate_name
                          ? <><span className="font-semibold">{r.candidate_name}</span>{r.email && <><br /><span className="text-xs text-green-900/60">{r.email}</span></>}</>
                          : r.email || <span className="text-green-900/50">Non ancora iniziato</span>}
                      </td>
                      <td>
                        {r.score === null
                          ? <span className="text-green-900/50">{r.submitted_at ? '–' : 'in attesa'}</span>
                          : <span className={test && r.score >= test.pass_score ? 'font-semibold text-leaf' : 'text-danger'}>{r.score}%</span>}
                      </td>
                      <td>{r.duration_ms === null ? '–' : mmss(r.duration_ms)}</td>
                      <td>
                        {!r.candidate_name && !r.tab_switches ? '–'
                          : r.tab_switches === 0 ? <span className="text-leaf">nessuna</span>
                          : <span className={r.tab_switches > 2 ? 'font-semibold text-amber-700' : ''}>{r.tab_switches > 2 && '⚠ '}{r.tab_switches} {r.tab_switches === 1 ? 'volta' : 'volte'}</span>}
                      </td>
                      <td>{r.co2_g === null ? '–' : `${r.co2_g.toFixed(2)} g`}</td>
                      <td>
                        {r.cert_code
                          ? <a className="text-leaf underline" href={`/cert/${encodeURIComponent(r.cert_code)}`} target="_blank" rel="noopener noreferrer">Certificato</a>
                          : '–'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-green-900/60">
                {test && `Soglia di superamento: ${test.pass_score}%. `}CO₂ totale stimata nella simulazione: {co2Total.toFixed(2)} g
              </p>
              <p className="mt-1 text-xs text-green-900/60">
                Uscite dal test: quante volte il candidato ha lasciato la pagina durante il test (altra scheda, altra app, schermo bloccato).
                Non cambia il punteggio: è un segnale da valutare, evidenziato da 3 in su.
              </p>
            </div>
          )}
        </section>

        {error && <p className="text-sm text-danger">{error}</p>}
      </div>
    </details>
  )
}
