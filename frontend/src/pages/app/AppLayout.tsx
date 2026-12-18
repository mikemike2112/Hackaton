import { useEffect, useMemo, useState } from 'react'
import type { Profile, AppCtx } from './useApp'
import { Outlet, useLocation, Navigate } from 'react-router-dom'
import type { Boost, Job } from '../../../../shared/types'
import { claimCertificates, getBoosts, getJobs } from '../../api/client'
import Sidebar from '../../components/app/Sidebar'
import TabBar from '../../components/app/TabBar'
import ThemeToggle from '../../components/ThemeToggle'
import { supabase } from '../../lib/supabase'
import { setActiveCandidate } from '../../lib/wallet'

export default function AppLayout() {
  const [userId, setUserId] = useState<string | null | undefined>(supabase ? undefined : null)
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (userId === undefined) return <p role="status">Caricamento…</p>
  return <CandidateArea key={userId ?? 'guest'} userId={userId} />
}

function CandidateArea({ userId }: { userId: string | null }) {
  const route = useLocation()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [boosts, setBoosts] = useState<Boost[]>([])
  const codes = useMemo(() => boosts.map(b => b.code), [boosts])
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  const [companySession, setCompanySession] = useState(false)
  useEffect(() => () => setActiveCandidate(null), [])
  useEffect(() => {
    let live = true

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

  const returnToken = route.state?.returnToken
  if (profile && typeof returnToken === 'string' && /^[a-zA-Z0-9_-]+$/.test(returnToken)) {
    return <Navigate replace to={`/t/${returnToken}`} />
  }

  const ctx: AppCtx = { profile, codes, boosts, jobs, loading, error, companySession, reload: () => {
    // aggiornamento in background: i dati restano a schermo finché arrivano i nuovi (niente pagina vuota)
    setError('')
    setTick(t => t + 1)
  } }

  return (
    <div className="wallpaper min-h-screen text-fg">
      <TabBar />
      <Sidebar name={profile?.name ?? null} />
      <div className="relative mx-auto max-w-[430px] px-5 pb-36 pt-8 md:ml-[270px] md:mr-0 md:max-w-6xl md:px-8 md:pb-16 md:pt-12">
        <ThemeToggle className="absolute right-5 top-9 z-10 md:hidden" />
        {error && <p role="alert" className="mb-4 rounded-xl bg-red-600/80 p-3 text-sm text-white">{error} {!companySession && <button className="underline" onClick={ctx.reload}>Riprova</button>}</p>}
        <Outlet key={userId ?? "guest"} context={ctx} />
      </div>
    </div>
  )
}
