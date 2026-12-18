import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ThemeToggle from '../components/ThemeToggle'
import { input as pill } from '../components/app/ui'
import { supabase } from '../lib/supabase'

const input = pill + ' mt-1 bg-black/5!'

// Accesso riservato agli amministratori CLAUDERS. Aziende e candidati entrano da /app.
export default function AdminLogin() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // già dentro come admin: dritto al pannello
  useEffect(() => {
    supabase?.auth.getSession().then(({ data: { session } }) => {
      if (session?.user.app_metadata?.role === 'admin') navigate('/admin', { replace: true })
    })
  }, [navigate])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setError('')
    setBusy(true)
    try {
      if (!supabase) throw Error('Supabase non configurato')
      const { data, error } = await supabase.auth.signInWithPassword({ email: String(f.get('email')).trim(), password: String(f.get('password')) })
      if (error) throw error
      if (data.user?.app_metadata?.role !== 'admin') {
        await supabase.auth.signOut() // non resta loggato da qui: aziende e candidati usano /app
        throw Error('Accesso riservato agli amministratori. Aziende e candidati accedono dall’area /app.')
      }
      navigate('/admin', { replace: true })
    } catch (err) { setError((err as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="wallpaper min-h-screen text-fg">
      <main className="mx-auto max-w-[430px] space-y-6 px-5 pb-16 pt-8 md:max-w-lg md:pt-12">
        <header className="flex items-start justify-between gap-4">
          <div>
            <Link to="/" className="display text-[32px] leading-none">CLAUDERS</Link>
            <p className="display-reg mt-2 text-base">Area amministratori</p>
          </div>
          <ThemeToggle />
        </header>
        <form onSubmit={submit} className="space-y-3 rounded-[20px] bg-white scheme-light p-5 text-ink">
          <h1 className="text-xl font-semibold">Accesso admin</h1>
          <label className="block text-sm font-semibold">Email
            <input name="email" type="email" required autoComplete="username" className={input} /></label>
          <label className="block text-sm font-semibold">Password
            <input name="password" type="password" required autoComplete="current-password" className={input} /></label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button disabled={busy} className="h-11 w-full rounded-full bg-lime font-bold text-ink disabled:opacity-50">{busy ? 'Attendi…' : 'Accedi'}</button>
        </form>
        <p className="text-sm text-fg/70">Sei un’azienda o un candidato? <Link to="/app" className="font-semibold underline">Accedi da qui</Link></p>
      </main>
    </div>
  )
}
