import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FutureBanner } from '../components/app/ui'
import ThemeToggle from '../components/ThemeToggle'

const Sec = ({ id, title, children, tone = 'dark' }: { id: string; title: string; children: ReactNode; tone?: 'dark' | 'light' }) => (
  <section id={id} className={`scroll-mt-28 px-5 py-20 sm:px-10 ${tone === 'light' ? 'bg-white text-ink' : ''}`}>
    <div className="mx-auto max-w-[88rem] space-y-8">
      <h2 className="display text-3xl sm:text-5xl">{title}</h2>
      {children}
    </div>
  </section>
)
const Card = ({ title, children, accent }: { title: string; children: ReactNode; accent?: boolean }) => (
  <div className={`rounded-[20px] p-6 ${accent ? 'bg-lime text-ink' : 'bg-glass backdrop-blur'}`}>
    <h3 className="text-xl font-semibold">{title}</h3>
    <div className="mt-2 text-base font-light leading-relaxed sm:text-lg">{children}</div>
  </div>
)

const TEAM = ['Michele Animobono', 'Amira Guendouz', 'Lorenzo Borzi', 'Devis Cesaretti', 'Amir Ghouzlani', 'Alessandro Urbani']
const DOCENTI = ['Prof.ssa Elisabetta Zingaretti', 'Prof. Matteo Arcangeli', 'Prof. Nicola Falcionelli']

// Landing della startup. Mantiene l'ingresso candidato col link/codice d'invito (→ /t/:token).
export default function Home() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [cert, setCert] = useState('')

  const onInvite = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const raw = String(new FormData(e.currentTarget).get('code')).trim()
    // accetta il link intero (…/t/<token>) o solo il codice
    const token = raw.split('/t/').pop()?.split(/[?#/]/)[0] ?? ''
    if (!token) return setError("Incolla il link o il codice dell'invito")
    navigate(`/t/${encodeURIComponent(token)}`)
  }
  const onCert = (e: FormEvent) => {
    e.preventDefault()
    const c = cert.trim()
    if (c) navigate(`/cert/${encodeURIComponent(c)}`)
  }

  return (
    <div className="wallpaper min-h-screen text-fg">
      <header className="sticky top-3 z-30 px-3">
        <nav aria-label="Principale" className="mx-auto flex max-w-[88rem] items-center justify-between gap-2 rounded-full bg-glass py-2 pl-3 pr-2 sm:gap-3 sm:py-3 sm:pl-7 sm:pr-3 shadow-[0_2px_20px_#0000001a] backdrop-blur-md">
          <a href="#top" className="display text-base sm:text-2xl">CLAUDERS</a>
          <div className="hidden items-center gap-6 text-base font-medium md:flex xl:gap-9 xl:text-lg">
            {[['come-funziona', 'Come funziona'], ['boosts', 'Boosts'], ['green', 'Green'], ['piani', 'Piani'], ['chi-siamo', 'Chi siamo']].map(([h, l]) => <a key={h} href={`#${h}`} className="hover:text-brand dark:hover:text-lime">{l}</a>)}
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <Link to="/app" className="rounded-full bg-brand px-2.5 py-2 text-sm sm:px-6 sm:py-3 sm:text-base xl:text-lg font-bold text-white">Candidati</Link>
            <Link to="/login" className="rounded-full bg-lime px-2.5 py-2 text-sm font-bold text-ink sm:px-5 sm:py-3 sm:text-base xl:text-lg">Accedi</Link>
            <Link to="/login?mode=signup" className="hidden sm:inline-block rounded-full border border-current px-2.5 py-2 text-sm sm:px-6 sm:py-3 sm:text-base xl:text-lg font-bold">Aziende</Link>
          </div>
        </nav>
      </header>

      <main id="top">
        {/* HERO */}
        <section className="mx-auto grid min-h-[calc(100svh-5rem)] max-w-[88rem] content-center items-center gap-x-10 gap-y-8 px-5 pb-20 pt-12 sm:px-10 lg:grid-cols-[2.2fr_1fr]">
          {/* titolo a tutta larghezza. nbsp dopo "si": non resta mai da solo a fine riga; da lg una frase per riga */}
          <h1 className="display text-[clamp(2rem,8vw,3.75rem)] leading-[0.95] lg:self-end lg:text-[clamp(3rem,5.4vw,5rem)]">
            <span className="lg:block">Le competenze</span> <span className="lg:block">si&nbsp;dimostrano,</span> <span className="lg:block">non si&nbsp;dichiarano.</span>
          </h1>
          <div className="space-y-6">
            <p className="max-w-3xl text-xl font-light leading-relaxed text-fg/85 sm:text-2xl">Test pratici e a tempo per selezionare il personale in ogni settore, su server alimentati dal sole. Chi li supera ottiene un Boost: un certificato che vale anche presso altre aziende.</p>
            <div className="flex flex-wrap gap-3">
              <Link to="/login" className="display-med rounded-full bg-lime px-8 py-4 text-lg text-ink sm:px-10 sm:py-5 sm:text-xl">Sono un'azienda</Link>
              <Link to="/app" className="display-med rounded-full bg-brand px-8 py-4 text-lg text-white sm:px-10 sm:py-5 sm:text-xl">Sono un candidato</Link>
            </div>
            <form onSubmit={onInvite} className="max-w-xl space-y-2">
              <label htmlFor="code" className="text-base text-fg/85 sm:text-lg">Hai ricevuto un invito? Incolla link o codice</label>
              <div className="flex gap-2">
                <input id="code" name="code" placeholder="https://…/t/codice oppure codice" onChange={() => setError('')}
                  className="min-w-0 flex-1 rounded-full bg-white px-5 py-3 text-lg text-ink sm:py-4 outline-none placeholder:text-muted focus:ring-2 focus:ring-lime" />
                <button className="rounded-full bg-glass px-7 text-lg font-bold backdrop-blur">Inizia</button>
              </div>
              {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            </form>
          </div>
          <div className="mx-auto w-[260px] rounded-[40px] lg:col-start-2 lg:row-span-2 lg:row-start-1 border-4 border-fg/30 bg-black p-3 shadow-2xl">
            <div className="wallpaper flex h-[460px] flex-col items-center justify-center gap-4 rounded-[28px] p-4 text-center">
              <img src="/figma/nav-boosts.png" alt="" className="bounce-small h-14 w-auto dark:invert" />
              <p className="display text-2xl">Boost ottenuto!</p>
              <div className="h-2 w-full overflow-hidden rounded-full bg-fg/20"><div className="h-full w-full bg-lime" /></div>
              <p className="text-sm text-fg/80">Il tuo futuro è la nostra impresa</p>
            </div>
          </div>
        </section>

        <Sec id="problema" title="Il problema">
          <div className="grid gap-4 md:grid-cols-3">
            <Card title="I CV non provano nulla">Ognuno scrive di saper fare tutto. Chi assume deve fidarsi di parole.</Card>
            <Card title="I colloqui costano tempo">Decine di incontri per scoprire, alla fine, chi sa davvero lavorare.</Card>
            <Card title="Il candidato riparte da zero">Ogni azienda rifà il suo test: la stessa competenza va dimostrata mille volte.</Card>
          </div>
        </Sec>

        <Sec id="come-funziona" title="Come funziona">
          <ol className="grid gap-4 md:grid-cols-3">
            {[['1', 'L’azienda crea il test', 'Quiz o prove con video, a tempo. Oppure sceglie un pacchetto pronto.'], ['2', 'Il candidato riceve un link', 'Nessun account: apre il link e svolge il test, con timer deciso dal server.'], ['3', 'Classifica e certificato', 'Il datore vede la classifica e la CO₂ del test; chi supera la soglia ottiene il Boost.']].map(([n, t, d]) => (
              <li key={n}><Card title={`${n}. ${t}`}>{d}</Card></li>
            ))}
          </ol>
        </Sec>

        <Sec id="video" title="Ferma il video sull'errore">
          <div className="grid items-center gap-6 md:grid-cols-2">
            <p className="text-xl font-light text-fg/85">Il candidato guarda un video di lavoro vero, un montaggio o un esercizio, e mette in pausa nell’istante in cui vede l’errore. Se è entro 1,5 secondi dal momento giusto, la risposta è corretta. Una prova pratica che nessun CV può simulare.</p>
            <div className="rounded-[20px] bg-glass p-5 backdrop-blur">
              <div className="flex h-32 items-center justify-center rounded-xl bg-black/50 text-sm text-white/60">▶ video di montaggio</div>
              <div className="relative mt-4 h-2 rounded-full bg-fg/20"><span className="absolute left-[62%] top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-lime" /></div>
              <p className="mt-3 text-center text-sm font-semibold">Errore qui!</p>
            </div>
          </div>
        </Sec>

        <Sec id="boosts" title="Boosts: lo superi una volta, lo usi ovunque">
          <div className="grid items-center gap-6 md:grid-cols-2">
            <div className="space-y-3 text-xl font-light text-fg/85">
              <p>Superato il test, ricevi un certificato con codice. Il codice è il tuo portafoglio: niente account da creare.</p>
              <p>Altre aziende possono accettare il tuo Boost come requisito: ti candidi al colloquio con un tocco, senza rifare il test.</p>
              <Link to="/app" className="display-med inline-block rounded-full bg-lime px-6 py-3 text-ink">Apri l’app candidato</Link>
            </div>
            <FutureBanner />
          </div>
        </Sec>

        <Sec id="green" title="Green, davvero">
          <div className="grid gap-4 md:grid-cols-3">
            <Card title="Server a energia solare" accent>Fotovoltaico + batteria. SOLAR: col sole girano anche i lavori pesanti. ECO: a batteria, solo i test in corso. FAILOVER: batteria critica, il traffico passa su un cloud 100% rinnovabile.</Card>
            <Card title="Clienti selezionati">All’iscrizione screening ESG su P.IVA e codice ATECO: i settori inquinanti sono rifiutati con motivo, i casi dubbi li valuta un admin.</Card>
            <Card title="CO₂ per ogni test">Misuriamo energia e CO₂ di ogni tentativo e le mostriamo al cliente, con il badge «servito al X% dal sole».</Card>
          </div>
        </Sec>

        <Sec id="pacchetti" title="Pacchetti pronti">
          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Personal Trainer · 299 €">Video di esercizi, scelta multipla a 10 opzioni di cui una «Nessun errore».</Card>
            <Card title="Installatore fotovoltaico · 349 €">Video di montaggio: riconosci gli errori di sicurezza e di cablaggio.</Card>
          </div>
        </Sec>

        <Sec id="piani" title="Piani">
          <div className="grid gap-4 md:grid-cols-3">
            <Card title="Standard · 45 €/mese">Quiz uguale per tutti i settori: domande a scelta multipla e vero/falso.</Card>
            <Card title="Piattaforma · 139 €/mese" accent>Builder completo, domande con video e «ferma il video sull’errore».</Card>
            <Card title="Piattaforma + pacchetti">139 €/mese + 299–349 € a pacchetto. Acquisti i nostri test pronti.</Card>
          </div>
        </Sec>

        <Sec id="chi-siamo" title="Chi siamo">
          <p className="max-w-2xl text-xl font-light text-fg/85">Progetto nato in 24 ore all’hackathon. Team CLAUDERS, IIS “Marconi Pieralisi”, Jesi – Lab. Informatica 1.</p>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {TEAM.map((m) => <li key={m} className="rounded-full bg-glass px-4 py-2 backdrop-blur">{m}</li>)}
          </ul>
          <p className="text-base text-fg/75">Docenti: {DOCENTI.join(' · ')}</p>
        </Sec>
      </main>

      <footer className="border-t border-fg/15 px-5 py-10 sm:px-10">
        <div className="mx-auto flex max-w-[88rem] flex-wrap items-end justify-between gap-6">
          <form onSubmit={onCert} className="space-y-2">
            <label htmlFor="cert" className="text-base text-fg/85">Verifica un certificato</label>
            <div className="flex gap-2">
              <input id="cert" value={cert} onChange={(e) => setCert(e.target.value)} placeholder="CLD-2026-ABC123"
                className="rounded-full bg-white px-4 py-2 text-ink outline-none placeholder:text-muted" />
              <button className="rounded-full bg-lime px-4 font-bold text-ink">Verifica</button>
            </div>
          </form>
          <nav aria-label="Link" className="flex gap-6 text-base">
            <Link to="/login" className="hover:text-brand dark:hover:text-lime">Area aziende</Link>
            <Link to="/app" className="hover:text-brand dark:hover:text-lime">App candidato</Link>
          </nav>
          <p className="display text-sm">CLAUDERS</p>
        </div>
      </footer>
    </div>
  )
}
