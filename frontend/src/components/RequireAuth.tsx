import { useEffect, useState, type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { getMyCompany } from '../api/client'
import { supabase } from '../lib/supabase'

// Datore: sessione + azienda 'active'. admin: sessione + app_metadata.role = 'admin'.
// ponytail: controllo solo all'ingresso della pagina → se l'admin cambia lo stato a sessione aperta,
// vale dal prossimo caricamento (il backend blocca comunque con 403).
export default function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  // Senza Supabase configurato non si entra: niente più modalità mock
  const [state, setState] = useState<'loading' | 'ok' | 'denied'>(supabase ? 'loading' : 'denied')

  useEffect(() => {
    if (!supabase) return
    let alive = true
    const set = (s: 'ok' | 'denied') => alive && setState(s)
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return set('denied')
      if (admin) return set(session.user.app_metadata?.role === 'admin' ? 'ok' : 'denied')
      const company = await getMyCompany().catch(() => null)
      set(company?.status === 'active' ? 'ok' : 'denied')
    })
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') set('denied')
    })
    return () => { alive = false; data.subscription.unsubscribe() }
  }, [admin])

  if (state === 'loading') return <p className="p-8 text-green-900/70">Caricamento…</p>
  // admin → login admin; azienda non attiva o senza sessione → /azienda (che rimanda ad /app se serve l'accesso)
  if (state === 'denied') return <Navigate to={admin ? '/login' : '/azienda'} replace />
  return children
}
