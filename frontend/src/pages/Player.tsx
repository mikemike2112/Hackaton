import { useEffect, useMemo, useRef, useState, type FormEvent, type Ref } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { Answer, CandidateTest, PublicQuestion } from '../../../shared/types'
import { getCandidateTest, MOCKS, saveAnswer, startAttempt, submitAttempt, tabSwitch } from '../api/client'
import { mmss } from '../lib/format'

// Il server è la fonte di verità. localStorage serve per: risposte non ancora inviate, posizione, differenza di orologio e, coi mock, tutto lo stato.
type Stored = {
  started_at: string | null; deadline: string | null; offset: number
  answers: Record<string, Answer>; pending: string[]; index: number; submitted_at: string | null
  passed: boolean | null; cert_code: string | null
}
const EMPTY: Stored = { started_at: null, deadline: null, offset: 0, answers: {}, pending: [], index: 0, submitted_at: null, passed: null, cert_code: null }

function load(token: string): Stored {
  try {
    const p = JSON.parse(localStorage.getItem(`attempt:${token}`) ?? 'null')
    if (p && typeof p === 'object' && p.answers && typeof p.answers === 'object' && Array.isArray(p.pending)) return { ...EMPTY, ...p }
  } catch { /* JSON corrotto o storage bloccato: stato vuoto */ }
  return EMPTY
}

const btn = 'rounded bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800 disabled:opacity-50'
const btn2 = 'rounded border border-green-700 px-4 py-2 font-medium text-green-700 hover:bg-green-50 disabled:opacity-50'
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Errore imprevisto')

// Ordine casuale ma stabile per seed (token): sopravvive al refresh, cambia tra candidati. Hash FNV-1a + mulberry32.
function shuffle<T>(xs: readonly T[], seed: string): T[] {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const rnd = () => {
    let t = (h = (h + 0x6d2b79f5) | 0)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function Player() {
  const { token = '' } = useParams()
  const [test, setTest] = useState<CandidateTest | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getCandidateTest(token).then(setTest).catch((e) => setError(msg(e)))
  }, [token])

  // i signed URL dei video scadono: se l'intro è rimasta aperta a lungo servono quelli nuovi
  const refresh = () => { getCandidateTest(token).then(setTest).catch(() => {}) }

  return (
    <main className="mx-auto max-w-xl p-8">
      {error && <p role="alert" className="text-red-600">{error}</p>}
      {!test && !error && <p className="text-green-900/70">Caricamento…</p>}
      {test && <Runner key={token} test={test} token={token} onStarted={refresh} />}
    </main>
  )
}

type VideoProps = { src?: string; ref?: Ref<HTMLVideoElement>; onReady?: (v: HTMLVideoElement) => void; onFail?: () => void }

function Video({ src, ref, onReady, onFail }: VideoProps) {
  const [failedSrc, setFailedSrc] = useState<string>() // legato al src: un signed URL nuovo riprova
  if (!src || !/^https?:\/\//.test(src) || failedSrc === src)
    return <p className="rounded border border-green-200 bg-green-50 p-6 text-center text-green-900/70">Video non disponibile</p>
  return (
    <video ref={ref} src={src} controls preload="metadata" playsInline className="w-full rounded"
      onLoadedMetadata={(e) => onReady?.(e.currentTarget)} onError={() => { setFailedSrc(src); onFail?.() }} />
  )
}

function Spot({ src, sec, onMark }: { src: string; sec?: number; onMark: (sec: number) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)
  const mark = () => {
    const v = video.current
    if (!v) return
    v.pause()
    onMark(Math.round(v.currentTime * 100) / 100)
  }
  return (
    <div className="mt-3 space-y-3">
      <Video src={src} ref={video} onFail={() => setReady(false)}
        onReady={(v) => { if (sec !== undefined) v.currentTime = sec; setReady(true) }} />
      <button type="button" className={`${btn} w-full`} disabled={!ready} onClick={mark}>Errore qui!</button>
      <p role="status" className="text-green-900/80">
        {sec === undefined
          ? 'Premi il pulsante nell’istante in cui vedi l’errore.'
          : `Errore segnato a ${sec.toLocaleString('it-IT', { maximumFractionDigits: 1 })} s. Per cambiarlo, premi di nuovo in un altro punto.`}
      </p>
    </div>
  )
}

function restore(test: CandidateTest, token: string): Stored {
  const l = load(token)
  if (MOCKS) return l
  const pending = l.pending.filter((id) => l.answers[id])
  const unsent = Object.fromEntries(pending.map((id) => [id, l.answers[id]]))
  return {
    ...l, pending,
    offset: test.now && Number.isFinite(Date.parse(test.now)) ? Date.parse(test.now) - Date.now() : l.offset,
    started_at: test.started_at, deadline: test.deadline, submitted_at: test.submitted_at,
    passed: test.passed, cert_code: test.cert_code,
    answers: { ...test.answers, ...unsent },
  }
}

function Runner({ test, token, onStarted }: { test: CandidateTest; token: string; onStarted: () => void }) {
  const [s, setS] = useState<Stored>(() => restore(test, token))
  const sRef = useRef(s)
  const [now, setNow] = useState(Date.now)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [startErr, setStartErr] = useState('')
  const [saveErr, setSaveErr] = useState('')
  const [submitErr, setSubmitErr] = useState('')
  const [confirming, setConfirming] = useState(false)
  const chain = useRef<Promise<void>>(Promise.resolve())
  const queued = useRef(new Set<string>()) // salvataggi in coda non ancora partiti
  const submitting = useRef(false)
  const autoTried = useRef(false)
  const clock = useRef({ at: 0, ms: {} as Record<string, number> })

  const update = (f: (p: Stored) => Stored) => {
    const n = f(sRef.current)
    sRef.current = n
    try { localStorage.setItem(`attempt:${token}`, JSON.stringify(n)) } catch { /* storage bloccato: si prosegue */ }
    setS(n)
  }

  const submitted = !!s.submitted_at
  const started = !!s.started_at && !!s.deadline
  const inProgress = started && !submitted
  const remaining = s.deadline ? Date.parse(s.deadline) - (now + s.offset) : Infinity
  const expired = remaining <= 0

  // salvataggi in serie: una risposta vecchia non sovrascrive una nuova
  const save = (id: string) => {
    if (queued.current.has(id)) return // quello in coda leggerà comunque la risposta più recente
    queued.current.add(id)
    chain.current = chain.current.then(async () => {
      queued.current.delete(id)
      const a = sRef.current.answers[id]
      if (!a) return
      try {
        await saveAnswer(token, id, a)
        update((p) => (p.answers[id] === a ? { ...p, pending: p.pending.filter((x) => x !== id) } : p))
        if (!sRef.current.pending.length) setSaveErr('')
      } catch (e) {
        if ((e as { status?: number }).status === 409) {
          // test già chiuso dal server: inutile ritentare, si passa alla consegna (idempotente)
          update((p) => ({ ...p, pending: [] }))
          setSaveErr('')
          submit(true)
        } else setSaveErr(msg(e))
      }
    })
  }
  const retryPending = () => sRef.current.pending.forEach(save)

  useEffect(() => {
    clock.current.at = Date.now()
    if (inProgress) retryPending()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!inProgress) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [inProgress])

  useEffect(() => {
    if (!inProgress) return
    const h = () => { if (document.hidden) tabSwitch(token).catch(() => {}) }
    document.addEventListener('visibilitychange', h)
    return () => document.removeEventListener('visibilitychange', h)
  }, [inProgress, token])

  async function submit(skipWait: boolean) {
    if (submitting.current) return
    submitting.current = true
    setBusy(true)
    setSubmitErr('')
    try {
      if (!skipWait) {
        retryPending()
        const left = () => Date.parse(sRef.current.deadline ?? '') - (Date.now() + sRef.current.offset)
        // mai oltre la deadline: dopo si consegna comunque (il server non accetta più risposte)
        await Promise.race([chain.current, new Promise((r) => setTimeout(r, Math.max(0, left())))])
        if (sRef.current.pending.length && left() > 0) throw new Error('Alcune risposte non sono state salvate. Riprova.')
      }
      const r = await submitAttempt(token)
      update((p) => ({ ...p, submitted_at: r.submitted_at, passed: r.passed, cert_code: r.cert_code }))
    } catch (e) {
      setSubmitErr(msg(e))
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  useEffect(() => {
    if (inProgress && expired && !busy && !autoTried.current) {
      autoTried.current = true
      submit(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  })

  async function start(e: FormEvent) {
    e.preventDefault()
    if (name.trim().length < 2) return setStartErr('Inserisci nome e cognome (almeno 2 caratteri).')
    setBusy(true)
    setStartErr('')
    try {
      const r = await startAttempt(token, name.trim())
      // Test già avviato in un'altra scheda: started_at è vecchio, vale l'orologio misurato allora.
      // ponytail: da un altro browser il countdown risulta troppo lungo (il server chiude comunque in tempo) → ora del server nella risposta di /start
      const prev = load(token)
      const o = prev.started_at === r.started_at ? prev.offset : Date.parse(r.started_at) - Date.now()
      clock.current.at = Date.now()
      setNow(Date.now())
      update((p) => ({ ...p, started_at: r.started_at, deadline: r.deadline, offset: Number.isFinite(o) ? o : 0 }))
      onStarted()
    } catch (e) {
      setStartErr(msg(e))
    } finally {
      setBusy(false)
    }
  }

  const spend = (id: string) => {
    const c = clock.current, n = Date.now()
    c.ms[id] = (c.ms[id] ?? sRef.current.answers[id]?.ms ?? 0) + Math.max(0, n - c.at)
    c.at = n
    return c.ms[id]
  }

  const qs = useMemo(() => shuffle(test.questions, token), [test.questions, token])
  const index = Math.min(s.index, Math.max(qs.length - 1, 0))
  const q: PublicQuestion | undefined = qs[index]

  const go = (i: number) => {
    if (q) spend(q.id)
    setConfirming(false)
    update((p) => ({ ...p, index: i }))
  }
  const answer = (v: number | boolean) => {
    if (!q) return
    const a: Answer = { v, ms: spend(q.id) }
    update((p) => ({ ...p, answers: { ...p.answers, [q.id]: a }, pending: p.pending.includes(q.id) ? p.pending : [...p.pending, q.id] }))
    save(q.id)
  }

  if (submitted)
    return (
      <section>
        <h1 className="text-2xl font-bold text-green-700">Test consegnato</h1>
        <p className="mt-2 text-green-900/80">Grazie per aver completato il test. Puoi chiudere questa pagina.</p>
        {s.passed && s.cert_code && (
          <Link className={`${btn} mt-6 inline-block`} to={`/cert/${s.cert_code}`}>Vedi il tuo certificato</Link>
        )}
      </section>
    )

  if (!started)
    return (
      <section>
        <h1 className="text-2xl font-bold text-green-700">{test.title}</h1>
        <p className="mt-2">{Math.round(test.duration_sec / 60)} minuti · {qs.length} domande</p>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-green-900/80">
          <li>Il tempo parte quando premi «Inizia» e non si ferma.</li>
          <li>Ogni risposta viene salvata subito.</li>
          <li>Allo scadere del tempo il test viene consegnato automaticamente.</li>
          <li>I cambi di scheda vengono conteggiati.</li>
          <li>Hai un solo tentativo.</li>
        </ul>
        <form onSubmit={start} className="mt-6 space-y-4">
          <label className="block">
            Nome e cognome (compare sul certificato)
            <input className="mt-1 block w-full rounded border border-green-300 px-3 py-2" name="name" autoComplete="name"
              required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          {startErr && <p role="alert" className="text-red-600">{startErr}</p>}
          <button className={btn} disabled={busy}>Inizia</button>
        </form>
      </section>
    )

  const a = q ? s.answers[q.id] : undefined
  const locked = expired || busy
  const unanswered = qs.filter((x) => !s.answers[x.id]).length
  const last = index === qs.length - 1
  const opts: { label: string; v: number | boolean }[] =
    q?.type === 'tf'
      ? [{ label: 'Vero', v: true }, { label: 'Falso', v: false }]
      : q && 'options' in q ? shuffle(q.options.map((label, v) => ({ label, v })), token + q.id) : [] // v = indice originale

  return (
    <section>
      <div className="flex items-center justify-between">
        <p className="text-green-900/70">Domanda {index + 1} di {qs.length}</p>
        <p role="timer" className={`font-mono text-xl font-bold ${remaining < 60_000 ? 'text-red-600' : 'text-green-700'}`}>{mmss(remaining)}</p>
      </div>

      {q && (
        <fieldset className="mt-4" disabled={locked}>
          <legend className="text-lg font-semibold text-green-800">{q.prompt}</legend>
          {q.type === 'video_mc' && <div className="mt-3"><Video key={q.id} src={q.media} /></div>}
          {q.type === 'video_spot' ? (
            <Spot key={q.id} src={q.media} sec={typeof a?.v === 'number' ? a.v : undefined} onMark={answer} />
          ) : (
            <div className="mt-3 space-y-2">
              {opts.map((o) => (
                <label key={String(o.v)} className="flex cursor-pointer items-center gap-2 rounded border border-green-200 p-2 hover:bg-green-50">
                  <input type="radio" name={q.id} checked={a?.v === o.v} onChange={() => answer(o.v)} />
                  {o.label}
                </label>
              ))}
            </div>
          )}
        </fieldset>
      )}

      {saveErr && (
        <p role="alert" className="mt-4 text-red-600">
          Salvataggio non riuscito: {saveErr}{' '}
          <button className="underline" onClick={retryPending}>Riprova</button>
        </p>
      )}

      {confirming && (
        <div className="mt-4 rounded border border-green-300 bg-green-50 p-4">
          <p>
            {unanswered > 0 ? `Domande senza risposta: ${unanswered}. ` : ''}Vuoi consegnare il test? Non potrai modificarlo.
          </p>
          <div className="mt-3 flex gap-2">
            <button className={btn} disabled={busy || expired} onClick={() => submit(false)}>Conferma consegna</button>
            <button className={btn2} disabled={busy} onClick={() => setConfirming(false)}>Annulla</button>
          </div>
        </div>
      )}

      {submitErr && (
        <p role="alert" className="mt-4 text-red-600">
          Consegna non riuscita: {submitErr}{' '}
          {expired && <button className="underline" disabled={busy} onClick={() => submit(true)}>Riprova consegna</button>}
        </p>
      )}
      {expired && !submitErr && <p className="mt-4 text-green-900/70">Tempo scaduto: consegna in corso…</p>}

      <div className="mt-6 flex justify-between">
        <button className={btn2} disabled={index === 0 || busy} onClick={() => go(index - 1)}>Indietro</button>
        {last ? (
          <button className={btn} disabled={busy || expired} onClick={() => setConfirming(true)}>Consegna</button>
        ) : (
          <button className={btn2} disabled={busy} onClick={() => go(index + 1)}>Avanti</button>
        )}
      </div>
    </section>
  )
}
