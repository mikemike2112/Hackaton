import { useEffect, useState } from 'react'
import type { EnergyMode, EnergyReading, EnergyState } from '../../../shared/types'
import { getEnergy, getEnergyHistory, setCloud } from '../api/client'

// Pannello energia (spostato dalla dashboard azienda al pannello admin).
const button = 'rounded bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800 disabled:opacity-50'
const MODE: Record<EnergyMode, { label: string; cls: string; desc: string }> = {
  SOLAR: { label: '☀️ SOLAR', cls: 'border-yellow-300 bg-yellow-50', desc: 'La produzione fotovoltaica supera il carico simulato.' },
  ECO: { label: '🔋 ECO', cls: 'border-amber-300 bg-amber-50', desc: 'La batteria copre il fabbisogno simulato.' },
  FAILOVER: { label: '☁️ FAILOVER', cls: 'border-sky-300 bg-sky-50', desc: 'Batteria critica. Il modello simula il passaggio alla rete.' },
}
const ENERGY_POLL_MS = 30_000 // stesso passo del collector

// Mini grafico della produzione FV nelle ultime 24 h (SVG, niente librerie)
function Sparkline({ data }: { data: EnergyReading[] }) {
  if (data.length < 2) return null
  const max = Math.max(...data.map((d) => d.pv_w), 1)
  const x = (i: number) => (i / (data.length - 1)) * 200
  const y = (w: number) => 40 - (w / max) * 36
  const pv = data.map((d, i) => `${x(i)},${y(d.pv_w)}`).join(' ')
  const hhmm = (ts: string) => new Date(ts).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
  return (
    <figure className="mt-4">
      {/* preserveAspectRatio none: il grafico riempie tutta la larghezza; tratti a spessore fisso */}
      <svg viewBox="0 0 200 40" preserveAspectRatio="none" className="h-28 w-full" role="img" aria-label="Produzione fotovoltaica nelle ultime 24 ore">
        <polygon points={`0,40 ${pv} 200,40`} fill="#facc15" />
        <polyline points={pv} fill="none" stroke="#eab308" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <div className="flex justify-between text-xs text-green-900/60">
        <span>{hhmm(data[0].ts)}</span><span>ora</span>
      </div>
      <figcaption className="text-xs text-green-900/60">
        Produzione FV, ultime 24 h (picco {Math.round(max)} W)
      </figcaption>
    </figure>
  )
}

export default function EnergyPanel() {
  const [energy, setEnergy] = useState<EnergyState | null>(null)
  const [energyError, setEnergyError] = useState('')
  const [history, setHistory] = useState<EnergyReading[]>([])
  const [cloud, setCloudOn] = useState(false)
  const [busy, setBusy] = useState(false)

  // Energia separata: se /energy non risponde il resto della pagina funziona
  useEffect(() => {
    const load = () => getEnergy().then((e) => { setEnergy(e); setEnergyError('') }).catch((e: Error) => setEnergyError(e.message))
    load()
    const id = setInterval(load, ENERGY_POLL_MS)
    return () => clearInterval(id)
  }, [])

  useEffect(() => { getEnergyHistory(24).then(setHistory).catch(() => {}) }, [])

  const onCloud = async () => {
    setBusy(true)
    try {
      setEnergy(await setCloud(!cloud))
      setCloudOn(!cloud)
    } catch (e) {
      setEnergyError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
  <section className={`rounded-lg border p-4 ${energy ? MODE[energy.mode].cls : 'border-green-200 bg-panel'}`}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-semibold">Energia della piattaforma · simulazione</h2>
      {energy && (
        <button className={button} disabled={busy} onClick={onCloud}>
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
  )
}
