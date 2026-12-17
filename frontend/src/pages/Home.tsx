import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const card = 'rounded-lg border border-green-200 bg-white p-6 space-y-3'
const button = 'rounded bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800'

// Ingresso unico: aziende (login Supabase) e candidati (senza account, D5: entrano col link d'invito).
export default function Home() {
  const navigate = useNavigate()
  const [error, setError] = useState('')

  const onCandidate = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const raw = String(new FormData(e.currentTarget).get('code')).trim()
    // accetta il link intero (…/t/<token>) o solo il codice
    const token = raw.split('/t/').pop()?.split(/[?#/]/)[0] ?? ''
    if (!token) return setError("Incolla il link o il codice dell'invito")
    navigate(`/t/${encodeURIComponent(token)}`)
  }

  return (
    <main className="mx-auto max-w-4xl space-y-8 p-6">
      <header className="space-y-1 text-center">
        <h1 className="text-3xl font-bold text-green-700">CLAUDERS</h1>
        <p className="text-green-900/70">Selezione del personale con prove pratiche, su server alimentati dal sole.</p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <section className={card}>
          <h2 className="text-xl font-semibold text-green-800">Area aziende</h2>
          <p className="text-sm text-green-900/70">
            Accedi o registra la tua azienda: crea posizioni, invia i test ai candidati e guarda classifica e CO₂.
          </p>
          <Link to="/login" className={`${button} inline-block`}>Accedi come azienda</Link>
        </section>

        <form className={card} onSubmit={onCandidate}>
          <h2 className="text-xl font-semibold text-green-800">Area candidati</h2>
          <p className="text-sm text-green-900/70">Non serve un account: incolla il link o il codice che hai ricevuto.</p>
          <label htmlFor="code" className="sr-only">Link o codice dell'invito</label>
          <input id="code" name="code" className="w-full rounded border border-green-300 px-3 py-2"
            placeholder="https://…/t/codice oppure codice" onChange={() => setError('')} />
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button className={button}>Inizia il test</button>
        </form>
      </div>

      <p className="text-center text-sm text-green-900/60">
        Hai un codice certificato? Verificalo su <code>/cert/&lt;codice&gt;</code>.
      </p>
    </main>
  )
}
