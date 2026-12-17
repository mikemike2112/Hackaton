import { useEffect, useState } from 'react'
import type { EnergyState, Position } from '../../../shared/types'
import { getEnergy, listPositions } from '../api/client'
import { supabase } from '../lib/supabase'

export default function Dashboard() {
  const [positions, setPositions] = useState<Position[]>([])
  const [energy, setEnergy] = useState<EnergyState | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([listPositions(), getEnergy()])
      .then(([p, e]) => { setPositions(p); setEnergy(e) })
      .catch((e: Error) => setError(e.message))
  }, [])

  return (
    <main className="mx-auto max-w-xl space-y-4 p-8">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-green-700">Dashboard</h1>
        {supabase && <button className="text-green-700 underline" onClick={() => supabase?.auth.signOut()}>Esci</button>}
      </header>
      <p className="text-green-900/70">Da implementare in feat/fe-dashboard</p>
      {error && <p className="text-red-600">{error}</p>}
      {energy && (
        <div className="rounded-lg border border-green-300 bg-green-50 p-4">
          <b>{energy.mode}</b> · FV {energy.pv_w} W · batteria {energy.battery_pct}% · sole {energy.solar_share_pct}%
        </div>
      )}
      <ul className="space-y-2">
        {positions.map((p) => (
          <li key={p.id} className="rounded border border-green-200 p-3">{p.title}</li>
        ))}
      </ul>
    </main>
  )
}
