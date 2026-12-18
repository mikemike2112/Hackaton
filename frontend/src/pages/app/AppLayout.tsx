import { useCallback, useEffect, useState } from 'react'
import { Outlet, useOutletContext } from 'react-router-dom'
import type { Boost, Job } from '../../../../shared/types'
import { getBoosts, getJobs } from '../../api/client'
import TabBar from '../../components/app/TabBar'
import ThemeToggle from '../../components/ThemeToggle'
import { addCode, getCodes } from '../../lib/wallet'

export type AppCtx = {
  codes: string[]; boosts: Boost[]; jobs: Job[]; loading: boolean; error: string
  reload: () => void
  add: (code: string) => Promise<string | null> // null = ok, altrimenti messaggio d'errore
  resetWallet: () => void
  syncCodes: () => void // rilegge il portafoglio (dopo Accedi)
}
export const useApp = () => useOutletContext<AppCtx>()

export default function AppLayout() {
  const [codes, setCodes] = useState(getCodes)
  const [boosts, setBoosts] = useState<Boost[]>([])
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let live = true
    setLoading(true)
    Promise.all([getBoosts(codes), getJobs(codes)])
      .then(([b, j]) => { if (live) { setBoosts(b); setJobs(j); setError('') } })
      .catch((e: Error) => { if (live) setError(e.message) })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [codes, tick])

  const add = useCallback(async (raw: string) => {
    const code = raw.trim().toUpperCase()
    if (!/^CLD-\d{4}-[A-Z0-9]{6}$/.test(code)) return 'Il codice ha la forma CLD-2026-ABC123'
    try {
      const found = await getBoosts([code])
      if (!found.some((b) => b.code === code)) return 'Codice non trovato'
      addCode(code)
      setCodes(getCodes())
      return null
    } catch (e) { return (e as Error).message }
  }, [])

  const ctx: AppCtx = {
    codes, boosts, jobs, loading, error, add,
    reload: () => setTick((t) => t + 1),
    resetWallet: () => setCodes([]),
    syncCodes: () => setCodes(getCodes()),
  }

  return (
    <div className="wallpaper min-h-screen text-fg">
      <TabBar />
      <div className="relative mx-auto max-w-[430px] px-5 pb-36 pt-8 md:max-w-6xl md:px-8 md:pb-16 md:pt-12">
        <ThemeToggle className="absolute right-5 top-9 z-10 md:hidden" />
        {error && <p role="alert" className="mb-4 rounded-xl bg-red-600/80 p-3 text-sm text-white">{error}</p>}
        <Outlet context={ctx} />
      </div>
    </div>
  )
}
