import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Company, EnergyMode, EnergyReading, EnergyState, Position, Test } from '../../../shared/types'
import { buyCatalogTest, createPosition, deleteTest, getEnergy, getEnergyHistory, getMyCompany, listPositions, listTests, setCloud, upgradePlan } from '../api/client'
import PositionCard from '../components/PositionCard'
import TestBuilder from '../components/TestBuilder'
import ThemeToggle from '../components/ThemeToggle'
import { supabase } from '../lib/supabase'

const button = 'rounded bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800 disabled:opacity-50'
const input = 'rounded border border-green-300 px-3 py-2'
const card = 'rounded-lg border border-green-200 bg-panel p-4'

const PLAN_LABEL = { standard: 'Standard', platform: 'Platform', platform_pack: 'Platform + Pack' }
const MODE: Record<EnergyMode, { label: string; cls: string; desc: string }> = {
  SOLAR: { label: '☀️ SOLAR', cls: 'border-yellow-300 bg-yellow-50', desc: 'Surplus solare: girano anche i lavori pesanti.' },
  ECO: { label: '🔋 ECO', cls: 'border-amber-300 bg-amber-50', desc: 'A batteria: solo i test in corso, lavori pesanti in attesa.' },
  FAILOVER: { label: '☁️ FAILOVER', cls: 'border-sky-300 bg-sky-50', desc: 'Batteria critica: traffico sul cloud 100% rinnovabile.' },
}
const ENERGY_POLL_MS = 30_000 // stesso passo del collector

// Mini grafico della produzione FV nelle ultime 24 h (SVG, niente librerie)
function Sparkline({ data }: { data: EnergyReading[] }) {
  if (data.length < 2) return null
  const max = Math.max(...data.map((d) => d.pv_w), 1)
  const pts = data.map((d, i) => `${(i / (data.length - 1)) * 200},${40 - (d.pv_w / max) * 36}`).join(' ')
  return (
    <figure className="mt-3">
      <svg viewBox="0 0 200 40" className="h-12 w-full" role="img" aria-label="Produzione fotovoltaica nelle ultime 24 ore">
        <polyline points={`0,40 ${pts} 200,40`} fill="#facc1555" stroke="none" />
        <polyline points={pts} fill="none" stroke="#ca8a04" strokeWidth="1.5" />
      </svg>
      <figcaption className="text-xs text-green-900/60">Produzione FV, ultime 24 h (picco {Math.round(max)} W)</figcaption>
    </figure>
  )
}

export default function Dashboard() {
  const [company, setCompany] = useState<Company | null>(null)
  const [tests, setTests] = useState<Test[]>([])
  const [positions, setPositions] = useState<Position[]>([])
  const [energy, setEnergy] = useState<EnergyState | null>(null)
  const [energyError, setEnergyError] = useState('')
  const [history, setHistory] = useState<EnergyReading[]>([])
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

  useEffect(() => { getEnergyHistory(24).then(setHistory).catch(() => {}) }, [])

  const catalog = tests.filter((t) => t.company_id === null)
  const own = tests.filter((t) => t.company_id !== null)
  // test creati dall'azienda (non copie del catalogo). ponytail: copia riconosciuta dal titolo come D20 → source_id nei tipi condivisi
  const custom = own.filter((o) => !catalog.some((c) => c.title === o.title))
  const boostChoices = [...catalog, ...custom]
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

  // modifica / eliminazione dei test propri
  const [editing, setEditing] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<Test | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const deleteDialog = useRef<HTMLDialogElement>(null)
  const askDelete = (t: Test) => { setToDelete(t); setDeleteError(''); deleteDialog.current?.showModal() }
  const onDelete = async () => {
    if (!toDelete) return
    setBusy('delete')
    try {
      await deleteTest(toDelete.id)
      setTests((prev) => prev.filter((x) => x.id !== toDelete.id))
      deleteDialog.current?.close()
    } catch (e) {
      setDeleteError((e as Error).message) // es. 409: usato da una posizione
    } finally {
      setBusy('')
    }
  }

  // popup di conferma: <dialog> nativo (focus, Esc e sfondo li gestisce il browser)
  const upgradeDialog = useRef<HTMLDialogElement>(null)
  const onUpgrade = () => act('upgrade', async () => {
    setCompany(await upgradePlan())
    upgradeDialog.current?.close()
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
      const p = await createPosition({
        title: String(f.get('title')).trim(), test_id: String(f.get('test_id')),
        accepted_boosts: f.getAll('boost').map(String),
        requirements: String(f.get('requirements') ?? '').trim() || undefined,
        city: String(f.get('city') ?? '').trim() || undefined,
      })
      setPositions((prev) => [...prev, p])
      form.reset()
    })
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-leaf">{company?.name ?? 'Dashboard'}</h1>
          {company && <p className="text-sm text-green-900/70">Piano {PLAN_LABEL[company.plan]} · ATECO {company.ateco}</p>}
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          {supabase && <button className="text-leaf underline" onClick={() => supabase?.auth.signOut()}>Esci</button>}
        </div>
      </header>

      {error && <p className="rounded border border-red-300 bg-red-50 p-3 text-danger">{error}</p>}

      {/* Energia */}
      <section className={`rounded-lg border p-4 ${energy ? MODE[energy.mode].cls : 'border-green-200 bg-panel'}`}>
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
                <div key={k} className="rounded bg-panel/70 p-2">
                  <dt className="text-xs text-green-900/60">{k}</dt>
                  <dd className="text-xl font-bold">{v}</dd>
                </div>
              ))}
            </dl>
            <Sparkline data={history} />
            <p className="mt-2 text-xs text-green-900/60">Aggiornato {new Date(energy.ts).toLocaleTimeString('it-IT')}</p>
          </>
        )}
      </section>

      {/* Posizioni */}
      <section className={`${card} space-y-3`}>
        <h2 className="text-lg font-semibold">Posizioni aperte</h2>
        <form onSubmit={onCreatePosition} className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <input name="title" required placeholder="Titolo posizione (es. PT sede Jesi)" className={`${input} min-w-0 flex-1`} />
          <select name="test_id" required defaultValue="" className={input} aria-label="Test">
            <option value="" disabled>Scegli il test…</option>
            {own.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
          <input name="requirements" maxLength={200} placeholder="Requisiti (es. patentino, 1 anno di esperienza)" aria-label="Requisiti" className={`${input} min-w-0 flex-1`} />
          <input name="city" maxLength={60} placeholder="Città" aria-label="Città" className={`${input} sm:w-32`} />
          {boostChoices.length > 0 && (
            <fieldset className="w-full rounded border border-green-200 p-2">
              <legend className="px-1 text-sm font-semibold">Boost accettati (certificati che danno accesso al colloquio)</legend>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {boostChoices.map((t) => (
                  <label key={t.id} className="flex items-center gap-1 text-sm">
                    <input type="checkbox" name="boost" value={t.id} />{t.title}{t.company_id && <span className="text-xs text-green-900/60">(tuo)</span>}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <button className={button} disabled={busy === 'position' || !own.length}>Crea</button>
        </form>
        {!own.length && <p className="text-sm text-green-900/60">Non hai ancora test: creane uno qui sotto («I tuoi test») o acquista un pacchetto dal catalogo.</p>}
        {positions.length === 0 && <p className="text-sm text-green-900/60">Nessuna posizione.</p>}
        <div className="space-y-2">
          {positions.map((p) => <PositionCard key={p.id} position={p} test={tests.find((t) => t.id === p.test_id)} catalog={catalog} />)}
        </div>
      </section>

      {/* Test propri e builder */}
      <section className={`${card} space-y-3`}>
        <h2 className="text-lg font-semibold">I tuoi test (boost personalizzati)</h2>
        <p className="text-sm text-green-900/70">Chi supera un tuo test riceve un certificato: puoi accettarlo come boost nelle tue posizioni.</p>
        {own.length === 0 ? <p className="text-sm text-green-900/60">Nessun test.</p> : (
          <ul className="divide-y divide-green-100 text-sm">
            {own.map((t) => (
              <li key={t.id} className="space-y-2 py-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{t.title}{!custom.includes(t) && <span className="ml-2 text-xs text-green-900/60">dal catalogo</span>}</span>
                  <span className="flex flex-wrap items-center gap-2 text-green-900/70">
                    {t.sector && `${t.sector} · `}{t.questions.length} domande · {Math.round(t.duration_sec / 60)} min · soglia {t.pass_score}%
                    {t.questions.some((q) => q.type === 'video_mc' || q.type === 'video_spot') && ' · 🎬 video'}
                    {t.questions.some((q) => q.type.startsWith('image')) && ' · 🖼 immagini'}
                    <button type="button" className="rounded border border-green-300 px-2 py-0.5 text-xs"
                      onClick={() => setEditing(editing === t.id ? null : t.id)}>{editing === t.id ? 'Chiudi' : 'Modifica'}</button>
                    <button type="button" className="rounded border border-red-300 px-2 py-0.5 text-xs text-danger" onClick={() => askDelete(t)}>Elimina</button>
                  </span>
                </div>
                {editing === t.id && company && (
                  <div className="rounded-lg border border-green-200 p-3">
                    <TestBuilder key={t.id} plan={company.plan} initial={t} onCancel={() => setEditing(null)}
                      onSaved={(u) => { setTests((prev) => prev.map((x) => (x.id === u.id ? u : x))); setEditing(null) }} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {company && (
          <details className="rounded-lg border border-green-200">
            <summary className="cursor-pointer p-3 font-semibold">+ Crea un test</summary>
            <div className="border-t border-green-100 p-3">
              <TestBuilder plan={company.plan} onSaved={(t) => setTests((prev) => [...prev, t])} />
            </div>
          </details>
        )}
      </section>

      {/* Catalogo */}
      <section className={`${card} space-y-3`}>
        <h2 className="text-lg font-semibold">Catalogo pacchetti green jobs</h2>
        {!canBuy && company && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3">
            <p className="text-sm text-amber-800">L'acquisto dei pacchetti richiede il piano Platform + Pack (hai {PLAN_LABEL[company.plan]}).</p>
            <button className={button} onClick={() => { setError(''); upgradeDialog.current?.showModal() }}>Passa a Platform + Pack</button>
          </div>
        )}
        {catalog.length === 0 && <p className="text-sm text-green-900/60">Catalogo vuoto.</p>}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
      <dialog ref={upgradeDialog} aria-labelledby="upgrade-title"
        className="m-auto w-[min(92vw,28rem)] rounded-xl border border-green-200 bg-panel p-0 shadow-xl backdrop:bg-black/50">
        <div className="space-y-4 p-6">
          <h2 id="upgrade-title" className="text-xl font-bold text-leaf">Passa a Platform + Pack</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Sblocca l'acquisto dei pacchetti del catalogo green jobs.</li>
            <li>Mantieni test video e builder del piano Platform.</li>
          </ul>
          <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
            Pagamento simulato: nella demo non viene addebitato nulla.
          </p>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="rounded border border-green-300 px-4 py-2" disabled={busy === 'upgrade'}
              onClick={() => upgradeDialog.current?.close()}>Annulla</button>
            <button type="button" className={button} disabled={busy === 'upgrade'} onClick={onUpgrade}>
              {busy === 'upgrade' ? 'Attivazione…' : 'Conferma e attiva'}
            </button>
          </div>
        </div>
      </dialog>
      <dialog ref={deleteDialog} aria-labelledby="delete-title"
        className="m-auto w-[min(92vw,28rem)] rounded-xl border border-red-300 bg-panel p-0 shadow-xl backdrop:bg-black/50">
        <div className="space-y-4 p-6">
          <h2 id="delete-title" className="text-xl font-bold text-danger">Eliminare il test?</h2>
          <p><b>{toDelete?.title}</b> e i suoi video verranno cancellati. L'operazione non si può annullare.</p>
          <p className="text-sm text-green-900/70">Un test usato da una posizione (come test o come boost accettato) non si può eliminare.</p>
          {deleteError && <p role="alert" className="text-sm text-danger">{deleteError}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="rounded border border-green-300 px-4 py-2" disabled={busy === 'delete'}
              onClick={() => deleteDialog.current?.close()}>Annulla</button>
            <button type="button" className="rounded bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800 disabled:opacity-50"
              disabled={busy === 'delete'} onClick={onDelete}>{busy === 'delete' ? 'Eliminazione…' : 'Elimina'}</button>
          </div>
        </div>
      </dialog>
    </main>
  )
}
