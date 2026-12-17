import { useState, type FormEvent } from 'react'
import { useApp } from './AppLayout'
import { input } from '../../components/app/ui'

export default function CodeForm({ title }: { title?: string }) {
  const { add } = useApp()
  const [v, setV] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const r = await add(v)
    setBusy(false)
    setErr(r ?? '')
    if (!r) setV('')
  }
  return (
    <form onSubmit={submit} className="space-y-2">
      {title && <label htmlFor="code-in" className="block text-sm font-semibold">{title}</label>}
      <div className="flex gap-2">
        <input id="code-in" value={v} onChange={(e) => setV(e.target.value)} placeholder="CLD-2026-ABC123" aria-label="Codice certificato"
          className={input} autoCapitalize="characters" />
        <button disabled={busy || !v.trim()} className="shrink-0 rounded-full bg-lime px-5 font-bold text-ink disabled:opacity-50">Aggiungi</button>
      </div>
      {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
    </form>
  )
}
