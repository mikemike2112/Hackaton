import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Plan, QuestionType, Test } from '../../../shared/types'
import { createTest, updateTest, uploadVideo, videoUrl } from '../api/client'

const button = 'rounded bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800 disabled:opacity-50'
const ghost = 'rounded border border-green-300 px-3 py-1 text-sm hover:bg-green-50 disabled:opacity-50'
const input = 'rounded border border-green-300 px-3 py-2'
const MAX_MB = 50 // come il backend (routes/media.js)
const MAX_IMAGE_MB = 5

const TYPES: { value: QuestionType; label: string; video: boolean }[] = [
  { value: 'mc', label: 'Scelta multipla', video: false },
  { value: 'tf', label: 'Vero / falso', video: false },
  { value: 'image_mc', label: 'Immagine + scelta multipla', video: false },
  { value: 'image_tf', label: 'Immagine + vero / falso', video: false },
  { value: 'video_mc', label: 'Video + scelta multipla', video: true },
  { value: 'video_spot', label: "Video: ferma sull'errore", video: true },
]

// Tipo di file richiesto dalla domanda
const mediaKind = (t: QuestionType) => (t.startsWith('video') ? 'video' : t.startsWith('image') ? 'image' : null)

// Bozza di una domanda: tiene i campi di tutti i tipi, così cambiare tipo non perde quello che è già scritto.
type Draft = {
  key: string; id?: string; type: QuestionType; prompt: string; points: number
  options: string[]; correct: number; tf: boolean
  media?: string; preview?: string; uploading?: boolean
  correct_sec?: number; tolerance: number
}
// chiave locale della bozza: crypto.randomUUID esiste solo in HTTPS/localhost, la dashboard si apre anche da http://<ip>
let seq = 0
const blank = (): Draft => ({
  key: `q${++seq}`, type: 'mc', prompt: '', points: 10, options: ['', ''], correct: 0, tf: true, tolerance: 1.5,
})

// Domanda salvata → bozza (modifica): l'id resta lo stesso
const fromQuestion = (q: Test['questions'][number]): Draft => ({
  ...blank(), id: q.id, type: q.type, prompt: q.prompt ?? '', points: q.points, media: q.media,
  preview: q.media && /^https?:\/\//.test(q.media) ? q.media : undefined,
  ...('options' in q && { options: q.options, correct: q.correct }),
  ...((q.type === 'tf' || q.type === 'image_tf') && { tf: q.correct }),
  ...(q.type === 'video_spot' && { correct_sec: q.correct_sec, tolerance: q.tolerance }),
})

// Builder dei test propri ("boost personalizzati"): domande a scelta multipla, vero/falso e, coi piani Platform, video.
// Con `initial` modifica un test esistente.
export default function TestBuilder({ plan, initial, onSaved, onCancel }: {
  plan: Plan; initial?: Test; onSaved: (t: Test) => void; onCancel?: () => void
}) {
  const video = plan !== 'standard'
  const [qs, setQs] = useState<Draft[]>(() => initial?.questions.map(fromQuestion) ?? [blank()])

  // anteprime dei video già caricati (signed URL nuovi, quelli salvati scadono)
  useEffect(() => {
    let alive = true
    for (const q of initial?.questions ?? []) {
      if (!q.media || /^https?:\/\//.test(q.media)) continue
      videoUrl(q.media).then((r) => {
        if (alive) setQs((prev) => prev.map((d) => (d.id === q.id ? { ...d, preview: r.url } : d)))
      }).catch(() => { /* anteprima non disponibile: il video resta salvato */ })
    }
    return () => { alive = false }
  }, [initial])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const players = useRef<Record<string, HTMLVideoElement | null>>({})

  const patch = (key: string, p: Partial<Draft>) => setQs((prev) => prev.map((q) => (q.key === key ? { ...q, ...p } : q)))

  const onFile = async (q: Draft, file?: File) => {
    if (!file) return
    const image = mediaKind(q.type) === 'image'
    const max = image ? MAX_IMAGE_MB : MAX_MB
    if (file.size > max * 1024 * 1024) return setError(`${image ? "L'immagine" : 'Il video'} supera ${max} MB`)
    setError('')
    patch(q.key, { uploading: true })
    try {
      const r = await uploadVideo(file)
      patch(q.key, { media: r.path, preview: r.url ?? undefined, correct_sec: undefined, uploading: false })
    } catch (e) {
      patch(q.key, { uploading: false })
      setError(`Caricamento non riuscito: ${(e as Error).message}`)
    }
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    const missing = qs.findIndex((q) => mediaKind(q.type) && !q.media)
    if (missing !== -1) return setError(`Domanda ${missing + 1}: carica ${mediaKind(qs[missing].type) === 'image' ? "l'immagine" : 'il video'}`)
    const spot = qs.findIndex((q) => q.type === 'video_spot' && q.correct_sec === undefined)
    if (spot !== -1) return setError(`Domanda ${spot + 1}: indica il secondo dell'errore`)
    setError('')
    setBusy(true)
    try {
      const save = (b: Omit<Test, 'id' | 'company_id'>) => (initial ? updateTest(initial.id, b) : createTest(b))
      const t = await save({
        title: String(f.get('title')).trim(),
        sector: String(f.get('sector') ?? '').trim() || null,
        duration_sec: Math.round(Number(f.get('minutes')) * 60),
        pass_score: Number(f.get('pass_score')),
        // il backend genera gli id; la validazione completa è la sua (validateTest)
        questions: qs.map((q) => {
          const base = { ...(q.id && { id: q.id }), prompt: q.prompt.trim(), points: q.points }
          if (q.type === 'tf') return { ...base, type: 'tf', correct: q.tf }
          if (q.type === 'image_tf') return { ...base, type: 'image_tf', correct: q.tf, media: q.media }
          if (q.type === 'video_spot') return { ...base, type: 'video_spot', media: q.media!, correct_sec: q.correct_sec!, tolerance: q.tolerance }
          return { ...base, type: q.type, options: q.options.map((o) => o.trim()), correct: q.correct, ...((q.type === 'video_mc' || q.type === 'image_mc') && { media: q.media }) }
        }) as Test['questions'],
      })
      onSaved(t)
      if (!initial) {
        form.reset()
        setQs([blank()])
      }
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-4">
        <input name="title" required maxLength={120} defaultValue={initial?.title} placeholder="Titolo (es. Istruttore sala – tecnica base)" aria-label="Titolo del test" className={`${input} sm:col-span-2`} />
        <input name="sector" maxLength={60} defaultValue={initial?.sector ?? ''} placeholder="Settore (es. Fitness)" aria-label="Settore" className={input} />
        <div className="flex gap-2">
          <label className="flex-1 text-xs">Minuti
            <input name="minutes" type="number" required min={1} max={180} defaultValue={initial ? Math.round(initial.duration_sec / 60) : 10} className={`${input} block w-full`} />
          </label>
          <label className="flex-1 text-xs">Soglia %
            <input name="pass_score" type="number" required min={0} max={100} defaultValue={initial?.pass_score ?? 60} className={`${input} block w-full`} />
          </label>
        </div>
      </div>
      {!video && <p className="text-xs text-green-900/60">Con il piano Standard: scelta multipla e vero/falso, anche con immagine. Le domande video sono incluse nei piani Platform.</p>}

      <ol className="space-y-3">
        {qs.map((q, i) => {
          const isVideo = q.type === 'video_mc' || q.type === 'video_spot'
          const isImage = mediaKind(q.type) === 'image'
          const hasOptions = q.type === 'mc' || q.type === 'video_mc' || q.type === 'image_mc'
          return (
            <li key={q.key} className="space-y-2 rounded-lg border border-green-200 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">Domanda {i + 1}</span>
                <select value={q.type} aria-label={`Tipo domanda ${i + 1}`} className={`${input} py-1`}
                  onChange={(e) => {
                    const type = e.target.value as QuestionType
                    // cambia il tipo di file (video ↔ immagine): quello caricato non vale più
                    const keep = mediaKind(type) === mediaKind(q.type)
                    patch(q.key, { type, ...(!keep && { media: undefined, preview: undefined, correct_sec: undefined }) })
                  }}>
                  {TYPES.filter((t) => video || !t.video).map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
                <label className="flex items-center gap-1 text-sm">Punti
                  <input type="number" min={1} max={100} required value={q.points} className={`${input} w-20 py-1`}
                    onChange={(e) => patch(q.key, { points: Number(e.target.value) })} />
                </label>
                <button type="button" className={`${ghost} ml-auto`} disabled={qs.length === 1}
                  onClick={() => setQs((prev) => prev.filter((x) => x.key !== q.key))}>Elimina</button>
              </div>

              <textarea value={q.prompt} required={q.type !== 'video_spot'} maxLength={500} rows={2} aria-label={`Testo domanda ${i + 1}`}
                placeholder={q.type === 'video_spot' ? "Istruzione per il candidato (es. Ferma il video quando vedi l'errore)" : 'Testo della domanda'}
                className={`${input} block w-full`} onChange={(e) => patch(q.key, { prompt: e.target.value })} />

              {isVideo && (
                <div className="space-y-2">
                  <label className="block text-sm">
                    Video (WebM o MP4, massimo {MAX_MB} MB){q.media && ' – caricato'}
                    <input type="file" accept="video/webm,video/mp4" className="mt-1 block text-sm" disabled={q.uploading}
                      aria-label={`Video domanda ${i + 1}`} onChange={(e) => onFile(q, e.target.files?.[0])} />
                  </label>
                  {q.uploading && <p role="status" className="text-sm">Caricamento del video…</p>}
                  {q.preview && (
                    <video ref={(el) => { players.current[q.key] = el }} src={q.preview} controls preload="metadata" className="max-h-64 w-full rounded" />
                  )}
                  {q.type === 'video_spot' && q.media && (
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <button type="button" className={ghost} disabled={!q.preview}
                        onClick={() => patch(q.key, { correct_sec: Math.round((players.current[q.key]?.currentTime ?? 0) * 10) / 10 })}>
                        Usa questo istante come errore
                      </button>
                      <label className="flex items-center gap-1">Secondo dell'errore
                        <input type="number" min={0} step={0.1} required value={q.correct_sec ?? ''} className={`${input} w-24 py-1`}
                          onChange={(e) => patch(q.key, { correct_sec: e.target.value === '' ? undefined : Number(e.target.value) })} />
                      </label>
                      <label className="flex items-center gap-1">Tolleranza ± s
                        <input type="number" min={0.1} max={10} step={0.1} required value={q.tolerance} className={`${input} w-20 py-1`}
                          onChange={(e) => patch(q.key, { tolerance: Number(e.target.value) })} />
                      </label>
                    </div>
                  )}
                </div>
              )}

              {isImage && (
                <div className="space-y-2">
                  <label className="block text-sm">
                    Immagine (JPG, PNG o WebP, massimo {MAX_IMAGE_MB} MB){q.media && ' – caricata'}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block text-sm" disabled={q.uploading}
                      aria-label={`Immagine domanda ${i + 1}`} onChange={(e) => onFile(q, e.target.files?.[0])} />
                  </label>
                  {q.uploading && <p role="status" className="text-sm">Caricamento dell'immagine…</p>}
                  {q.preview && <img src={q.preview} alt={`Anteprima domanda ${i + 1}`} className="max-h-64 rounded object-contain" />}
                </div>
              )}

              {hasOptions && (
                <fieldset className="space-y-1">
                  <legend className="text-sm">Opzioni (seleziona quella corretta)</legend>
                  {q.options.map((o, j) => (
                    <div key={j} className="flex items-center gap-2">
                      <input type="radio" name={`correct-${q.key}`} checked={q.correct === j} aria-label={`Opzione ${j + 1} corretta`}
                        onChange={() => patch(q.key, { correct: j })} />
                      <input value={o} required maxLength={200} placeholder={`Opzione ${j + 1}`} aria-label={`Opzione ${j + 1}`}
                        className={`${input} min-w-0 flex-1 py-1`}
                        onChange={(e) => patch(q.key, { options: q.options.map((x, k) => (k === j ? e.target.value : x)) })} />
                      <button type="button" className={ghost} disabled={q.options.length <= 2} aria-label={`Togli opzione ${j + 1}`}
                        onClick={() => patch(q.key, {
                          options: q.options.filter((_, k) => k !== j),
                          correct: q.correct === j ? 0 : q.correct > j ? q.correct - 1 : q.correct,
                        })}>✕</button>
                    </div>
                  ))}
                  <button type="button" className={ghost} disabled={q.options.length >= 12}
                    onClick={() => patch(q.key, { options: [...q.options, ''] })}>+ Opzione</button>
                </fieldset>
              )}

              {(q.type === 'tf' || q.type === 'image_tf') && (
                <div className="flex gap-4 text-sm">
                  Risposta corretta:
                  <label className="flex items-center gap-1"><input type="radio" checked={q.tf} onChange={() => patch(q.key, { tf: true })} name={`tf-${q.key}`} />Vero</label>
                  <label className="flex items-center gap-1"><input type="radio" checked={!q.tf} onChange={() => patch(q.key, { tf: false })} name={`tf-${q.key}`} />Falso</label>
                </div>
              )}
            </li>
          )
        })}
      </ol>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={ghost} disabled={qs.length >= 100} onClick={() => setQs((prev) => [...prev, blank()])}>+ Aggiungi domanda</button>
        {onCancel && <button type="button" className={`${ghost} ml-auto`} disabled={busy} onClick={onCancel}>Annulla</button>}
        <button className={`${button} ${onCancel ? '' : 'ml-auto'}`} disabled={busy || qs.some((q) => q.uploading)}>
          {busy ? 'Salvataggio…' : initial ? 'Salva le modifiche' : 'Salva il test'}
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </form>
  )
}
