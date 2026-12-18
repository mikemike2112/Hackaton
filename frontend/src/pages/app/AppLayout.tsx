import { useEffect, useMemo, useState } from 'react'
import { Outlet, useOutletContext } from 'react-router-dom'
import type { Boost, Job } from '../../../../shared/types'
import { claimAttempt, claimCertificates, getBoosts, getJobs } from '../../api/client'
import TabBar from '../../components/app/TabBar'
import ThemeToggle from '../../components/ThemeToggle'
import { supabase } from '../../lib/supabase'
import { setActiveCandidate } from '../../lib/wallet'

type Profile = { id: string; name: string; email: string }
export type AppCtx = {
  profile: Profile | null
  codes: string[]; boosts: Boost[]; jobs: Job[]; loading: boolean; error: string
  companySession: boolean // sessione aziendale attiva: il form candidato non ha senso
  reload: () => void
}
export const useApp = () => useOutletContext<AppCtx>()

// Test superati da anonimo (link /t/:token): collegali al profilo appena entrato. Errori di rete → riprova al prossimo accesso.
async function claimPending() {
  let list: string[] = []
  try {
    const p: unknown = JSON.parse(localStorage.getItem('pendingClaims') ?? '[]')
    list = Array.isArray(p) ? p.filter((t): t is string => typeof t === 'string') : []
  } catch { /* ignora */ }
  if (!list.length) return
  const keep: string[] = []
  for (const t of list) {
    try { await claimAttempt(t) } catch (e) {
      const st = (e as { status?: number }).status
      if (st === undefined || st >= 500) keep.push(t) // 404/409/403 sono definitivi
    }
  }
  try { keep.length ? localStorage.setItem('pendingClaims', JSON.stringify(keep)) : localStorage.removeItem('pendingClaims') } catch { /* ignora */ }
}

export default function AppLayout() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [boosts, setBoosts] = useState<Boost[]>([])
  const codes = useMemo(() => boosts.map(b => b.code), [boosts])
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  const [companySession, setCompanySession] = useState(false)
  const [userId, setUserId] = useState<string | null>()
  useEffect(() => {
    if (!supabase) { setUserId(null); return }
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    setBoosts([])
    setJobs([])
    setProfile(null)
    setActiveCandidate(null)
  }, [userId])

  useEffect(() => {
    if (userId === undefined) return
    let live = true
    setLoading(true)
    setError('')
    setCompanySession(false)

    async function load() {
      if (userId && supabase) {
        const { data: { user }, error } = await supabase.auth.getUser()
        if (error || !user || user.id !== userId) throw Error('Sessione scaduta. Accedi di nuovo.')
        if (user.user_metadata.account_type === 'candidate') {
          const result = await supabase.from('candidate_profiles').select('full_name').eq('id', user.id).single()
          if (result.error) throw Error('Profilo non disponibile. Verifica la migrazione 006 su Supabase.')
          if (!live) return
          if (location.search.includes('recupera=1')) {
            await claimCertificates()
            history.replaceState(history.state, '', location.pathname)
          }
          if (!live) return
          const p = {id:user.id, name:result.data.full_name, email:user.email ?? ''}
          setActiveCandidate(p)
          setProfile(p)
          await claimPending()
          const b = await getBoosts()
          if (live) setBoosts(b)
        } else if (live) {
          setCompanySession(true)
          setError('Sessione aziendale attiva. Esci dal profilo per accedere come candidato.')
        }
      }
      const j = await getJobs()
      if (live) setJobs(j)
    }
    load().catch(e => { if (live) setError(e.message ?? "Errore caricamento profilo") }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [userId, tick])

  const ctx: AppCtx = { profile, codes, boosts, jobs, loading, error, companySession, reload: () => setTick(t => t + 1) }

  return (
    <div className="wallpaper min-h-screen text-fg">
      <TabBar />
      <div className="relative mx-auto max-w-[430px] px-5 pb-36 pt-8 md:max-w-6xl md:px-8 md:pb-16 md:pt-12">
        <ThemeToggle className="absolute right-5 top-9 z-10 md:hidden" />
        {error && <p role="alert" className="mb-4 rounded-xl bg-red-600/80 p-3 text-sm text-white">{error}</p>}
        <Outlet key={userId ?? "guest"} context={ctx} />
      </div>
    </div>
  )
}
