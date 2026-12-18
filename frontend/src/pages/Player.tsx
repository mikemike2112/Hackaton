import { useEffect, useMemo, useRef, useState, type FormEvent, type Ref } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { Answer, CandidateTest, PublicQuestion } from '../../../shared/types'
import { claimAttempt, getCandidateTest, saveAnswer, startAttempt, submitAttempt, tabSwitch } from '../api/client'
import ThemeToggle from '../components/ThemeToggle'
import { mmss } from '../lib/format'
import { supabase } from '../lib/supabase'
import { getName } from '../lib/wallet'

// Il server è la fonte di verità. localStorage serve per: risposte non ancora inviate, posizione, differenza di orologio.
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

const btn = 'text-center rounded-full bg-lime px-6 py-3 font-bold text-ink disabled:opacity-50'
const btn2 = 'text-center rounded-full border border-fg/50 bg-glass px-6 py-3 font-semibold text-fg backdrop-blur disabled:opacity-50'

// Gioco: tutto si basa su risposte DATE e sul tempo, mai su giuste/sbagliate (non si devono svelare le soluzioni).

// Mascotte: il runner avanza sulla pista in proporzione alle risposte date, salta a ogni risposta;
// a metà pista c'è una tappa, al 100% rimbalza e il traguardo si illumina.
function Mascot({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0
  const tag = pct === 100 ? ' · traguardo!' : pct >= 50 ? ' · metà strada!' : ''
  return (
    <div className="mt-3">
      <div className="relative h-14">
        <div className="absolute inset-x-0 bottom-0 h-2 overflow-hidden rounded-full bg-fg/20">
          <div className="h-full rounded-full bg-lime transition-all duration-700" style={{ width: `${pct}%` }} />
        </div>
        <span aria-hidden="true" className={`absolute bottom-0 left-1/2 h-4 w-1 -translate-x-1/2 rounded-full transition-colors duration-700 ${pct >= 50 ? 'bg-lime' : 'bg-fg/30'}`} />
        <span className="absolute bottom-2 transition-all duration-700" style={{ left: `calc((100% - 3rem) * ${pct / 100})` }}>
          {/* key: a ogni risposta nuova l'immagine rinasce e il salto riparte */}
          <img key={done} src="/figma/nav-boosts.png" alt="" aria-hidden="true"
            className={`h-10 w-auto dark:invert ${pct === 100 ? 'bounce-small' : done ? 'hop' : ''}`} />
        </span>
      </div>
      <p className="mt-1 text-right text-sm text-fg/80">{done}/{total} risposte{tag}</p>
    </div>
  )
}

// Pallini delle domande: risposta data / da fare / attuale. Si può saltare a qualsiasi domanda.
function QuestionMap({ ids, answered, index, disabled, onGo }: { ids: string[]; answered: (id: string) => boolean; index: number; disabled: boolean; onGo: (i: number) => void }) {
  return (
    <nav aria-label="Domande" className="mt-3 flex flex-wrap gap-2">
      {ids.map((id, i) => (
        <button key={id} type="button" disabled={disabled} onClick={() => onGo(i)}
          aria-label={`Domanda ${i + 1}${answered(id) ? ', risposta data' : ''}`} aria-current={i === index ? 'step' : undefined}
          className={`h-8 w-8 rounded-full text-sm font-bold transition-colors ${answered(id) ? 'bg-lime text-ink' : 'border border-fg/30 bg-glass'} ${i === index ? 'ring-2 ring-fg ring-offset-2 ring-offset-transparent' : ''}`}>
          {i + 1}
        </button>
      ))}
    </nav>
  )
}

// Timer a semaforo: tempo abbondante, metà consumata, ultimo minuto (lampeggia negli ultimi 10 s).
function timerClass(remaining: number, total: number) {
  if (remaining < 60_000) return `bg-red-600 text-white ${remaining < 10_000 ? 'timer-pulse' : ''}`
  if (remaining < total * 0.5) return 'bg-amber-400 text-ink'
  return 'bg-glass backdrop-blur'
}

// Coriandoli quando il test è superato: solo CSS, posizioni fisse (niente casuale tra un render e l'altro).
const CONFETTI = ['#BFFF00', '#2547E7', '#04CBF9', '#ffffff', '#BFFF00', '#04CBF9']
function Confetti() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {Array.from({ length: 36 }, (_, i) => (
        <span key={i} className="confetti" style={{
          left: `${(i * 37) % 100}%`, background: CONFETTI[i % CONFETTI.length],
          animationDelay: `${(i % 9) * 0.12}s`, animationDuration: `${2.2 + (i % 5) * 0.35}s`,
          width: i % 3 ? 8 : 12, height: i % 2 ? 14 : 8,
        }} />
      ))}
    </div>
  )
}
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
  return <PlayerView key={token} token={token} />
}

function PlayerView({ token }: { token: string }) {
  const [test, setTest] = useState<CandidateTest | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getCandidateTest(token).then(setTest).catch((e) => setError(msg(e)))
  }, [token])

  // i signed URL dei video scadono: se l'intro è rimasta aperta a lungo servono quelli nuovi
  const refresh = () => { getCandidateTest(token).then(setTest).catch(() => {}) }

  return (
    <main className="wallpaper min-h-screen text-fg">
      <div className="mx-auto max-w-[430px] px-5 py-5 md:max-w-3xl lg:max-w-5xl">
        {/* durante il test il toggle sta accanto al timer (vedi Runner): qui solo per intro e fine */}
        <div className="player-toggle mb-2 flex justify-end"><ThemeToggle /></div>
        {error && <p role="alert" className="rounded-xl bg-red-600/80 p-3 text-white">{error}</p>}
        {!test && !error && <p className="text-fg/70">Caricamento…</p>}
        {test && <Runner key={token} test={test} token={token} onStarted={refresh} />}
      </div>
    </main>
  )
}

type VideoProps = { src?: string; ref?: Ref<HTMLVideoElement>; onReady?: (v: HTMLVideoElement) => void; onFail?: () => void }

function Video({ src, ref, onReady, onFail }: VideoProps) {
  const [failedSrc, setFailedSrc] = useState<string>() // legato al src: un signed URL nuovo riprova
  if (!src || !/^https?:\/\//.test(src) || failedSrc === src)
    return <p className="rounded-2xl bg-glass p-6 text-center text-fg/70">Video non disponibile</p>
  return (
    <video ref={ref} src={src} controls preload="metadata" playsInline className="w-full rounded-2xl"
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
    <div className="mx-auto mt-3 space-y-3 lg:max-w-3xl">
      <Video src={src} ref={video} onFail={() => setReady(false)}
        onReady={(v) => { if (sec !== undefined) v.currentTime = sec; setReady(true) }} />
      <button type="button" className={`${btn} w-full`} disabled={!ready} onClick={mark}>Errore qui!</button>
      <p role="status" className="text-fg/80">
        {sec === undefined
          ? 'Premi il pulsante nell’istante in cui vedi l’errore.'
          : `Errore segnato a ${sec.toLocaleString('it-IT', { maximumFractionDigits: 1 })} s. Per cambiarlo, premi di nuovo in un altro punto.`}
      </p>
    </div>
  )
}

// Scena interattiva (design Figma "Quiz"): una stanza con più oggetti. Passando su un oggetto si accende,
// cliccandolo si apre la domanda su quell'oggetto; dopo la risposta l'oggetto sparisce dalla scena.
type SceneQ = Extract<PublicQuestion, { type: 'scene' }>
const sceneKey = (q: PublicQuestion) => (q.type === 'scene' ? q.media.split('?')[0] : null) // signed URL: conta il path
function Scene({ objects, onPick }: { objects: SceneQ[]; onPick: (q: SceneQ) => void }) {
  const [hover, setHover] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const base = objects[0]
  return (
    <div className={`relative mx-auto mt-3 aspect-[354/628] max-h-[70vh] overflow-hidden rounded-[20px] transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`}>
      {base && <img src={base.media} alt="Scena da esplorare" decoding="sync" className="absolute inset-0 h-full w-full object-cover"
        ref={(el) => { if (el?.complete) setReady(true) }} onLoad={() => setReady(true)} />}
      {objects.map((o) => (
        <img key={o.id} src={o.layer} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-[filter] duration-200"
          style={hover === o.id ? { filter: 'drop-shadow(0 0 3px #2f5bff) drop-shadow(0 0 8px #2f5bff)' } : undefined} />
      ))}
      {/* sfumature in alto e in basso come nel design */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-black to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black to-transparent" />
      {objects.map((o) => (
        <button key={o.id} type="button" aria-label={o.title ?? 'Oggetto della scena'} className="absolute cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-lime"
          style={{ left: `${o.hotspot.x}%`, top: `${o.hotspot.y}%`, width: `${o.hotspot.w}%`, height: `${o.hotspot.h}%` }}
          onMouseEnter={() => setHover(o.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(o.id)} onBlur={() => setHover(null)}
          onClick={() => onPick(o)} />
      ))}
      <p className="pointer-events-none absolute inset-x-0 bottom-4 px-4 text-center text-sm font-medium text-white/90">
        {objects.length > 0 && `Oggetti da esaminare: ${objects.length}`}
      </p>
    </div>
  )
}

// Risposta aperta: si conferma col pulsante, poi si torna alla scena
function OpenAnswer({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const [text, setText] = useState(value)
  return (
    <>
      <textarea value={text} rows={6} maxLength={2000} aria-label="La tua risposta" placeholder="Scrivi qua la tua risposta..."
        className="mt-4 block w-full resize-none rounded-[20px] bg-white scheme-light p-5 text-base font-medium text-ink placeholder:text-muted"
        onChange={(e) => setText(e.target.value)} />
      <button type="button" className={`${btn} mt-3 w-full`} disabled={!text.trim()} onClick={() => onSave(text)}>Conferma risposta</button>
    </>
  )
}

function restore(test: CandidateTest, token: string): Stored {
  const l = load(token)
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
  const [name, setName] = useState(getName) // precompilato dalla registrazione in /app
  // sessione candidato Supabase (se c'è): collegamento esplicito del risultato al profilo
  const [me, setMe] = useState<{ name: string; email: string } | null>(null)
  const [link, setLink] = useState(true)
  const [claimed, setClaimed] = useState(!!test.linked)
  const [claimErr, setClaimErr] = useState('')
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
  const buzzed = useRef(new Set<number>()) // vibrazioni già fatte (60 s, 10 s)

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

  useEffect(() => {
    supabase?.auth.getSession().then(({ data }) => {
      const u = data.session?.user
      if (u?.user_metadata.account_type !== 'candidate') return
      const n = String(u.user_metadata.full_name ?? '')
      setMe({ name: n, email: u.email ?? '' })
      setName((p) => p || n)
    })
  }, [])

  async function claim() {
    setClaimErr('')
    try {
      await claimAttempt(token)
      setClaimed(true)
    } catch (e) {
      setClaimErr(msg(e))
    }
  }

  async function start(e: FormEvent) {
    e.preventDefault()
    if (name.trim().length < 2) return setStartErr('Inserisci nome e cognome (almeno 2 caratteri).')
    setBusy(true)
    setStartErr('')
    try {
      const r = await startAttempt(token, name.trim(), !!me && link)
      setClaimed(r.linked)
      // l'orologio del server è già misurato dal GET (now): started_at può essere vecchio se il test è già avviato altrove
      const o = sRef.current.offset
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

  // vibrazione (solo telefoni che la supportano) quando il tempo scende sotto 60 s e 10 s, una volta sola
  useEffect(() => {
    if (!inProgress) return
    for (const t of [60_000, 10_000]) {
      // solo se la soglia è appena passata: riaprendo la pagina a test inoltrato non vibra
      if (remaining <= t && remaining > t - 2000 && !buzzed.current.has(t)) {
        buzzed.current.add(t)
        navigator.vibrate?.(t === 10_000 ? [120, 80, 120] : 200)
      }
    }
  }, [inProgress, remaining])

  const spend = (id: string) => {
    const c = clock.current, n = Date.now()
    c.ms[id] = (c.ms[id] ?? sRef.current.answers[id]?.ms ?? 0) + Math.max(0, n - c.at)
    c.at = n
    return c.ms[id]
  }

  // ordine casuale, ma gli oggetti della stessa scena restano vicini (una stanza = un blocco)
  // immagini delle scene scaricate e decodificate subito: aprendo la stanza non c'è il lampo nero
  const preload = useRef<HTMLImageElement[]>([])
  useEffect(() => {
    preload.current = test.questions.flatMap((x) => (x.type === 'scene' ? [x.media, x.layer] : [])).map((src) => {
      const i = new Image()
      i.src = src
      i.decode().catch(() => { /* la mostra comunque l'<img> */ })
      return i
    })
  }, [test.questions])

  const qs = useMemo(() => {
    const mixed = shuffle(test.questions, token)
    const out: PublicQuestion[] = []
    for (const x of mixed) {
      if (out.includes(x)) continue
      const k = sceneKey(x)
      out.push(...(k ? mixed.filter((y) => sceneKey(y) === k) : [x]))
    }
    return out
  }, [test.questions, token])
  const index = Math.min(s.index, Math.max(qs.length - 1, 0))
  const q: PublicQuestion | undefined = qs[index]

  const go = (i: number) => {
    if (q) spend(q.id)
    setConfirming(false)
    setOpen(null)
    update((p) => ({ ...p, index: i }))
  }
  const [open, setOpen] = useState<string | null>(null) // oggetto della scena aperto
  // domanda a cui si risponde: l'oggetto aperto della stanza (l'indice resta sulla stanza, la mappa non salta)
  const cur: PublicQuestion | undefined = (open ? qs.find((x) => x.id === open) : undefined) ?? q
  const answer = (v: number | boolean | string) => {
    if (!cur) return
    const id = cur.id
    const a: Answer = { v, ms: spend(id) }
    update((p) => ({ ...p, answers: { ...p.answers, [id]: a }, pending: p.pending.includes(id) ? p.pending : [...p.pending, id] }))
    save(id)
  }

  if (submitted)
    return s.passed ? (
      <>
      {/* fuori da .pop: dentro un elemento trasformato "fixed" non coprirebbe lo schermo */}
      <Confetti />
      <section className="pop mx-auto max-w-xl space-y-5 pt-6 text-center">
        <img src="/figma/nav-boosts.png" alt="" className="bounce-small mx-auto h-24 w-auto dark:invert" />
        <h1 className="display text-4xl">Boost ottenuto!</h1>
        <p className="text-fg/80">Hai superato il test. {claimed ? 'Il Boost è già nel tuo profilo.' : 'Per averlo nel tuo profilo, collegalo.'} Conserva il link al certificato.</p>
        {claimErr && <p role="alert" className="text-danger">{claimErr}</p>}
        <div className="flex flex-col gap-3">
          {!claimed && (me
            ? <button className={btn2} onClick={claim}>Aggiungi al mio profilo</button>
            : <Link className={btn2} to="/app" state={{ returnToken: token }}>Accedi per aggiungerlo al profilo</Link>)}
          {s.cert_code && <Link className={btn} to={`/cert/${s.cert_code}`}>Vedi certificato</Link>}
          <Link className={btn2} to="/app/colloqui">Candidati alle aziende che lo accettano</Link>
        </div>
      </section>
      </>
    ) : (
      <section className="mx-auto max-w-xl space-y-3 pt-6">
        <h1 className="display text-3xl">Test consegnato</h1>
        <p className="text-fg/80">Grazie per aver completato il test. Questa volta niente Boost: puoi provare un altro test.</p>
        <Link className={btn2} to="/app#test">Torna ai test</Link>
      </section>
    )

  if (!started)
    return (
      <section className="mx-auto max-w-xl space-y-5 pt-4">
        <h1 className="display text-[32px] leading-tight">{test.title}</h1>
        <p className="display-reg text-lg">{Math.round(test.duration_sec / 60)} minuti · {qs.length} domande</p>
        <ul className="list-disc space-y-1 pl-5 text-fg/85">
          <li>Il tempo parte quando premi «Inizia» e non si ferma.</li>
          <li>Ogni risposta viene salvata subito.</li>
          <li>Allo scadere del tempo il test viene consegnato automaticamente.</li>
          <li>I cambi di scheda vengono conteggiati.</li>
          <li>Hai un solo tentativo.</li>
        </ul>
        <form onSubmit={start} className="space-y-4">
          <label className="block font-medium">
            Nome e cognome (compare sul certificato)
            <input className="mt-2 block w-full rounded-full bg-white px-4 py-3 font-normal text-ink outline-none focus:ring-2 focus:ring-lime" name="name" autoComplete="name"
              required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          {me && !claimed && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={link} onChange={(e) => setLink(e.target.checked)} />
              Collega il risultato al profilo di {me.name || me.email}
            </label>
          )}
          {startErr && <p role="alert" className="text-danger">{startErr}</p>}
          <button className={`${btn} w-full`} disabled={busy}>Inizia</button>
        </form>
      </section>
    )

  const a = cur ? s.answers[cur.id] : undefined
  const locked = expired || busy
  const unanswered = qs.filter((x) => !s.answers[x.id]).length
  // blocco della scena corrente: le frecce lo saltano tutto
  const key = q ? sceneKey(q) : null
  const first = key ? qs.findIndex((x) => sceneKey(x) === key) : index
  const end = key ? qs.length - 1 - [...qs].reverse().findIndex((x) => sceneKey(x) === key) : index
  const room = key ? qs.slice(first, end + 1) as SceneQ[] : []
  const opened = !!open && cur?.type === 'scene' && room.includes(cur)
  const obj = opened ? cur as SceneQ : null
  const last = end === qs.length - 1
  // risposto all'oggetto: se la stanza è finita si passa da soli alla domanda dopo (o alla consegna)
  const closeObject = (id: string) => {
    if (room.some((o) => o.id !== id && !s.answers[o.id])) return setOpen(null)
    if (!last) return go(end + 1)
    setOpen(null)
    setConfirming(true)
  }
  const opts: { label: string; v: number | boolean }[] =
    cur?.type === 'tf' || cur?.type === 'image_tf'
      ? [{ label: 'Vero', v: true }, { label: 'Falso', v: false }]
      : cur && 'options' in cur && cur.options ? shuffle(cur.options.map((label, v) => ({ label, v })), token + cur.id) : [] // v = indice originale

  const answered = qs.filter((x) => s.answers[x.id]).length
  // mappa: nelle stanze i pallini si riempiono in ordine (1, 2, 3…) qualunque oggetto si scelga
  const filled = new Set<string>()
  for (let i = 0; i < qs.length;) {
    const k = sceneKey(qs[i])
    let j = i + 1
    while (k && j < qs.length && sceneKey(qs[j]) === k) j++
    const block = qs.slice(i, j)
    block.slice(0, block.filter((x) => s.answers[x.id]).length).forEach((x) => filled.add(x.id))
    i = j
  }
  const roomDone = room.filter((o) => s.answers[o.id]).length

  return (
    <section>
      <div className="flex items-start justify-between gap-3">
        <h1 className="display min-w-0 text-[28px] leading-tight">{test.title}</h1>
        <div className="flex shrink-0 items-center gap-2">
          {/* ponytail: nasconde il toggle in cima alla pagina, qui sta accanto al timer */}
          <style>{'.player-toggle{display:none}'}</style>
          <ThemeToggle />
          <p role="timer" className={`shrink-0 rounded-full px-3 py-1 font-mono text-lg font-bold transition-colors duration-500 ${timerClass(remaining, test.duration_sec * 1000)}`}>{mmss(remaining)}</p>
        </div>
      </div>
      <Mascot done={answered} total={qs.length} />
      <QuestionMap ids={qs.map((x) => x.id)} answered={(id) => filled.has(id)} index={key ? first + Math.min(roomDone, room.length - 1) : index} disabled={busy}
        onGo={(i) => { const k = sceneKey(qs[i]); go(k ? qs.findIndex((x) => sceneKey(x) === k) : i) }} />
      <p className="display-thin mt-4 text-[32px] leading-none">{key && !opened ? 'Seleziona un oggetto' : `Domanda ${(key ? first + roomDone : index) + 1}`}</p>

      {q?.type === 'scene' && (
        <fieldset className="mt-3" disabled={locked}>
          {!obj ? (
            <Scene objects={room.filter((o) => !s.answers[o.id])} onPick={(o) => setOpen(o.id)} />
          ) : (
            <div className="pop">
              <button type="button" className="text-sm font-semibold text-fg/80 underline" onClick={() => setOpen(null)}>← Torna alla scena</button>
              {obj.title && <h2 className="display-med mt-3 text-[32px] leading-[32px]">{obj.title}</h2>}
              <legend className="mt-4 text-base font-medium leading-[22px]">{obj.prompt}</legend>
              {obj.options ? (
                <div className="mt-4 grid gap-2">
                  {opts.map((o) => (
                    <label key={String(o.v)} className="flex cursor-pointer items-center gap-3 rounded-[20px] border-2 border-transparent bg-white scheme-light p-3 text-ink">
                      <input type="radio" name={obj.id} checked={a?.v === o.v} onChange={() => { answer(o.v); closeObject(obj.id) }} className="accent-brand" />
                      {o.label}
                    </label>
                  ))}
                </div>
              ) : (
                <OpenAnswer key={obj.id} value={typeof a?.v === 'string' ? a.v : ''} onSave={(v) => { answer(v); closeObject(obj.id) }} />
              )}
            </div>
          )}
        </fieldset>
      )}

      {q && q.type !== 'scene' && (
        <fieldset className={`mt-3 ${q.type === 'video_mc' || q.type.startsWith('image') ? 'lg:grid lg:grid-cols-[3fr_2fr] lg:gap-x-6' : ''}`} disabled={locked}>
          <legend className="text-base font-medium md:text-xl">{q.prompt}</legend>
          {q.type === 'video_mc' && <div className="mt-3"><Video key={q.id} src={q.media} /></div>}
          {q.type.startsWith('image') && q.media && (
            <img key={q.id} src={q.media} alt="Immagine della domanda" loading="lazy" decoding="async" className="mt-3 max-h-[60vh] w-full rounded-[20px] bg-white object-contain" />
          )}
          {q.type === 'video_spot' ? (
            <Spot key={q.id} src={q.media} sec={typeof a?.v === 'number' ? a.v : undefined} onMark={answer} />
          ) : (
            <div className={`mt-3 grid content-start gap-2 ${q.type === 'video_mc' || q.type.startsWith('image') ? '' : 'md:grid-cols-2 md:gap-3'}`}>
              {opts.map((o) => {
                const sel = a?.v === o.v
                return (
                  <label key={String(o.v)} className={`flex cursor-pointer items-center gap-3 rounded-[20px] border-2 bg-white scheme-light p-3 text-ink ${sel ? 'border-lime bg-lime/30 font-semibold' : 'border-transparent'}`}>
                    <input type="radio" name={q.id} checked={sel} onChange={() => answer(o.v)} className="accent-brand" />
                    {o.label}
                  </label>
                )
              })}
            </div>
          )}
        </fieldset>
      )}

      {saveErr && (
        <p role="alert" className="mt-4 text-danger">
          Salvataggio non riuscito: {saveErr}{' '}
          <button className="underline" onClick={retryPending}>Riprova</button>
        </p>
      )}

      {confirming && (
        <div className="mt-4 rounded-[20px] bg-white p-4 text-ink">
          <p>
            {unanswered > 0 ? `Domande senza risposta: ${unanswered}. ` : ''}Vuoi consegnare il test? Non potrai modificarlo.
          </p>
          <div className="mt-3 flex gap-2">
            <button className={`${btn} bg-brand text-white`} disabled={busy || expired} onClick={() => submit(false)}>Conferma consegna</button>
            <button className="rounded-full border border-ink/30 px-6 py-3 font-semibold disabled:opacity-50" disabled={busy} onClick={() => setConfirming(false)}>Annulla</button>
          </div>
        </div>
      )}

      {submitErr && (
        <p role="alert" className="mt-4 text-danger">
          Consegna non riuscita: {submitErr}{' '}
          {expired && <button className="underline" disabled={busy} onClick={() => submit(true)}>Riprova consegna</button>}
        </p>
      )}
      {expired && !submitErr && <p className="mt-4 text-fg/70">Tempo scaduto: consegna in corso…</p>}

      <div className="mt-6 flex items-center justify-between">
        <button aria-label="Domanda precedente" className="flex h-[70px] w-[70px] items-center justify-center rounded-full bg-[#d6f5cc]/80 backdrop-blur disabled:opacity-40"
          disabled={first === 0 || busy} onClick={() => go(first - 1)}>
          <img src="/figma/arrow.png" alt="" className="h-8 rotate-180" />
        </button>
        {last ? (
          <button className={btn} disabled={busy || expired} onClick={() => setConfirming(true)}>Consegna</button>
        ) : (
          <button aria-label="Domanda successiva" className="flex h-[70px] w-[70px] items-center justify-center rounded-full bg-[#d6f5cc]/80 backdrop-blur disabled:opacity-40"
            disabled={busy} onClick={() => go(end + 1)}>
            <img src="/figma/arrow.png" alt="" className="h-8" />
          </button>
        )}
      </div>
    </section>
  )
}
