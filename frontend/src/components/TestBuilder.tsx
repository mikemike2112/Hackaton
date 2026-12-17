import { useRef, useState, type FormEvent } from 'react'
import type { Plan, QuestionType, Test } from '../../../shared/types'
import { createTest, uploadVideo } from '../api/client'

const button = 'rounded bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800 disabled:opacity-50'
const ghost = 'rounded border border-green-300 px-3 py-1 text-sm hover:bg-green-50 disabled:opacity-50'
const input = 'rounded border border-green-300 px-3 py-2'
const MAX_MB = 50 // come il backend (routes/media.js)

const TYPES: { value: QuestionType; label: string; video: boolean }[] = [
  { value: 'mc', label: 'Scelta multipla', video: false },
  { value: 'tf', label: 'Vero / falso', video: false },
  { value: 'video_mc', label: 'Video + scelta multipla', video: true },
  { value: 'video_spot', label: "Video: ferma sull'errore", video: true },
]

// Bozza di una domanda: tiene i campi di tutti i tipi, così cambiare tipo non perde quello che è già scritto.
type Draft = {
  key: string; type: QuestionType; prompt: string; points: number
  options: string[]; correct: number; tf: boolean
  media?: string; preview?: string; uploading?: boolean
  correct_sec?: number; tolerance: number
}
const blank = (): Draft => ({
  key: crypto.randomUUID(), type: 'mc', prompt: '', points: 10, options: ['', ''], correct: 0, tf: true, tolerance: 1.5,
})

// Builder dei test propri ("boost personalizzati"): domande a scelta multipla, vero/falso e, coi piani Platform, video.
export default function TestBuilder({ plan, onCreated }: { plan: Plan; onCreated: (t: Test) => void }) {
  const video = plan !== 'standard'
  const [qs, setQs] = useState<Draft[]>([blank()])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const players = useRef<Record<string, HTMLVideoElement | null>>({})

  const patch = (key: string, p: Partial<Draft>) => setQs((prev) => prev.map((q) => (q.key === key ? { ...q, ...p } : q)))

  const onFile = async (q: Draft, file?: File) => {
    if (!file) return
    if (file.size > MAX_MB * 1024 * 1024) return setError(`Il video supera ${MAX_MB} MB`)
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
    const missing = qs.findIndex((q) => TYPES.find((t) => t.value === q.type)!.video && !q.media)
    if (missing !== -1) return setError(`Domanda ${missing + 1}: carica il video`)
    const spot = qs.findIndex((q) => q.type === 'video_spot' && q.correct_sec === undefined)
    if (spot !== -1) return setError(`Domanda ${spot + 1}: indica il secondo dell'errore`)
    setError('')
    setBusy(true)
    try {
      const t = await createTest({
        title: String(f.get('title')).trim(),
        sector: String(f.get('sector') ?? '').trim() || null,
        duration_sec: Math.round(Number(f.get('minutes')) * 60),
        pass_score: Number(f.get('pass_score')),
        // il backend genera gli id; la validazione completa è la sua (validateTest)
        questions: qs.map((q) => {
          const base = { prompt: q.prompt.trim(), points: q.points }
          if (q.type === 'tf') return { ...base, type: 'tf', correct: q.tf }
          if (q.type === 'video_spot') return { ...base, type: 'video_spot', media: q.media!, correct_sec: q.correct_sec!, tolerance: q.tolerance }
          return { ...base, type: q.type, options: q.options.map((o) => o.trim()), correct: q.correct, ...(q.type === 'video_mc' && { media: q.media }) }
        }) as Test['questions'],
      })
      onCreated(t)
      form.reset()
      setQs([blank()])
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-4">
        <input name="title" required maxLength={120} placeholder="Titolo (es. Istruttore sala – tecnica base)" aria-label="Titolo del test" className={`${input} sm:col-span-2`} />
        <input name="sector" maxLength={60} placeholder="Settore (es. Fitness)" aria-label="Settore" className={input} />
        <div className="flex gap-2">
          <label className="flex-1 text-xs">Minuti
            <input name="minutes" type="number" required min={1} max={180} defaultValue={10} className={`${input} block w-full`} />
          </label>
          <label className="flex-1 text-xs">Soglia %
            <input name="pass_score" type="number" required min={0} max={100} defaultValue={60} className={`${input} block w-full`} />
          </label>
        </div>
      </div>
      {!video && <p className="text-xs text-green-900/60">Con il piano Standard: scelta multipla e vero/falso. Le domande video sono incluse nei piani Platform.</p>}

      <ol className="space-y-3">
        {qs.map((q, i) => {
          const isVideo = q.type === 'video_mc' || q.type === 'video_spot'
          const hasOptions = q.type === 'mc' || q.type === 'video_mc'
          return (
            <li key={q.key} className="space-y-2 rounded-lg border border-green-200 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">Domanda {i + 1}</span>
                <select value={q.type} aria-label={`Tipo domanda ${i + 1}`} className={`${input} py-1`}
                  onChange={(e) => patch(q.key, { type: e.target.value as QuestionType })}>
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

              {q.type === 'tf' && (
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
        <button className={`${button} ml-auto`} disabled={busy || qs.some((q) => q.uploading)}>{busy ? 'Salvataggio…' : 'Salva il test'}</button>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </form>
  )
}
