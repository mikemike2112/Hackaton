import { useEffect, useState, type FormEvent } from 'react'
import type { Company, EnergyMode, EnergyState, Position, Test } from '../../../shared/types'
import { buyCatalogTest, createPosition, getEnergy, getMyCompany, listPositions, listTests, setCloud } from '../api/client'
import PositionCard from '../components/PositionCard'
import { supabase } from '../lib/supabase'

const button = 'rounded bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800 disabled:opacity-50'
const input = 'rounded border border-green-300 px-3 py-2'
const card = 'rounded-lg border border-green-200 bg-white p-4'

const PLAN_LABEL = { standard: 'Standard', platform: 'Platform', platform_pack: 'Platform + Pack' }
const MODE: Record<EnergyMode, { label: string; cls: string; desc: string }> = {
  SOLAR: { label: '☀️ SOLAR', cls: 'border-yellow-300 bg-yellow-50', desc: 'Surplus solare: girano anche i lavori pesanti.' },
  ECO: { label: '🔋 ECO', cls: 'border-amber-300 bg-amber-50', desc: 'A batteria: solo i test in corso, lavori pesanti in attesa.' },
  FAILOVER: { label: '☁️ FAILOVER', cls: 'border-sky-300 bg-sky-50', desc: 'Batteria critica: traffico sul cloud 100% rinnovabile.' },
}
const ENERGY_POLL_MS = 30_000 // stesso passo del collector

export default function Dashboard() {
  const [company, setCompany] = useState<Company | null>(null)
  const [tests, setTests] = useState<Test[]>([])
  const [positions, setPositions] = useState<Position[]>([])
  const [energy, setEnergy] = useState<EnergyState | null>(null)
  const [energyError, setEnergyError] = useState('')
  const [cloud, setCloudOn] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  useEffect(() => {
    Promise.all([getMyCompany(), listTests(), listPositions()])
      .then(([c, t, p]) => { setCompany(c); setTests(t); setPositions(p) })
      .catch((e: Error) => setError(e.message))
  }, [])

  // Energia separata: finché /energy non esiste (501) il resto della dashboard funziona
  useEffect(() => {
    const load = () => getEnergy().then((e) => { setEnergy(e); setEnergyError('') }).catch((e: Error) => setEnergyError(e.message))
    load()
    const id = setInterval(load, ENERGY_POLL_MS)
    return () => clearInterval(id)
  }, [])

  const catalog = tests.filter((t) => t.company_id === null)
  const own = tests.filter((t) => t.company_id !== null)
  const canBuy = company?.plan === 'platform_pack'

  const act = async (key: string, fn: () => Promise<void>) => {
    setError('')
    setBusy(key)
    try { await fn() } catch (e) { setError((e as Error).message) } finally { setBusy('') }
  }

  const onBuy = (t: Test) => act(`buy-${t.id}`, async () => {
    const copy = await buyCatalogTest(t.id)
    setTests((prev) => [...prev, copy])
  })

  const onCloud = () => act('cloud', async () => {
    const e = await setCloud(!cloud)
    setEnergy(e)
    setCloudOn(!cloud)
  })

  const onCreatePosition = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    act('position', async () => {
      const p = await createPosition({ title: String(f.get('title')).trim(), test_id: String(f.get('test_id')) })
      setPositions((prev) => [...prev, p])
      form.reset()
    })
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-green-700">{company?.name ?? 'Dashboard'}</h1>
          {company && <p className="text-sm text-green-900/70">Piano {PLAN_LABEL[company.plan]} · ATECO {company.ateco}</p>}
        </div>
        {supabase && <button className="text-green-700 underline" onClick={() => supabase?.auth.signOut()}>Esci</button>}
      </header>

      {error && <p className="rounded border border-red-300 bg-red-50 p-3 text-red-700">{error}</p>}

      {/* Energia */}
      <section className={`rounded-lg border p-4 ${energy ? MODE[energy.mode].cls : 'border-green-200 bg-white'}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Energia della piattaforma</h2>
          {energy && (
            <button className={button} disabled={busy === 'cloud'} onClick={onCloud}>
              {cloud ? '☀️ Torna il sole' : '☁️ Passa una nuvola'}
            </button>
          )}
        </div>
        {!energy && <p className="text-sm text-green-900/60">{energyError ? `Dati energia non disponibili (${energyError})` : 'Caricamento…'}</p>}
        {energy && (
          <>
            <p className="mt-1"><b>{MODE[energy.mode].label}</b> – {MODE[energy.mode].desc}</p>
            <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Produzione FV', `${Math.round(energy.pv_w)} W`],
                ['Batteria', `${Math.round(energy.battery_pct)}%`],
                ['Consumo', `${Math.round(energy.load_w)} W`],
                ['Servito dal sole (24 h)', `${Math.round(energy.solar_share_pct)}%`],
              ].map(([k, v]) => (
                <div key={k} className="rounded bg-white/70 p-2">
                  <dt className="text-xs text-green-900/60">{k}</dt>
                  <dd className="text-xl font-bold">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-xs text-green-900/60">Aggiornato {new Date(energy.ts).toLocaleTimeString('it-IT')}</p>
          </>
        )}
      </section>

      {/* Posizioni */}
      <section className={`${card} space-y-3`}>
        <h2 className="text-lg font-semibold">Posizioni aperte</h2>
        <form onSubmit={onCreatePosition} className="flex flex-wrap gap-2">
          <input name="title" required placeholder="Titolo posizione (es. PT sede Jesi)" className={`${input} min-w-0 flex-1`} />
          <select name="test_id" required defaultValue="" className={input} aria-label="Test">
            <option value="" disabled>Scegli il test…</option>
            {own.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
          <button className={button} disabled={busy === 'position' || !own.length}>Crea</button>
        </form>
        {!own.length && <p className="text-sm text-green-900/60">Non hai ancora test: acquista un pacchetto dal catalogo qui sotto.</p>}
        {positions.length === 0 && <p className="text-sm text-green-900/60">Nessuna posizione.</p>}
        <div className="space-y-2">
          {positions.map((p) => <PositionCard key={p.id} position={p} test={tests.find((t) => t.id === p.test_id)} />)}
        </div>
      </section>

      {/* Catalogo */}
      <section className={`${card} space-y-3`}>
        <h2 className="text-lg font-semibold">Catalogo pacchetti green jobs</h2>
        {!canBuy && company && <p className="text-sm text-amber-800">L'acquisto dei pacchetti richiede il piano Platform + Pack.</p>}
        {catalog.length === 0 && <p className="text-sm text-green-900/60">Catalogo vuoto.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {catalog.map((t) => {
            // D20: il backend non blocca il doppio acquisto → controllo per titolo
            const bought = own.some((o) => o.title === t.title)
            return (
              <article key={t.id} className="flex flex-col justify-between gap-3 rounded-lg border border-green-200 p-3">
                <div>
                  <h3 className="font-semibold">{t.title}</h3>
                  <p className="text-sm text-green-900/70">
                    {t.sector && `${t.sector} · `}{t.questions.length} domande · {Math.round(t.duration_sec / 60)} min · soglia {t.pass_score}%
                  </p>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold">{t.price != null ? `${t.price} €` : ''}</span>
                  <button className={button} disabled={bought || !canBuy || busy === `buy-${t.id}`} onClick={() => onBuy(t)}>
                    {bought ? 'Già acquistato' : 'Acquista'}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </main>
  )
}
