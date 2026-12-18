import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Avatar } from '../../components/app/ui'
import { supabase } from '../../lib/supabase'
import { useApp } from './useApp'

const Chevron = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
)
const RADII = [10, 20, 40, 80]
const CIRCLE: Record<number, number> = { 10: 70, 20: 120, 40: 210, 80: 320 }

export default function Profilo() {
  const { boosts, jobs, profile, companySession } = useApp()
  const nav = useNavigate()
  const [confirm, setConfirm] = useState(false)
  const [notice, setNotice] = useState('')
  // ponytail: raggio solo visivo (cerchio sulla mappa demo), non filtra gli annunci → collegarlo a Home con la geolocalizzazione
  const [km, setKm] = useState(40)
  const name = profile?.name || boosts[0]?.candidate_name || 'Candidato'
  const colloqui = jobs.filter((j) => j.request_status).length

  return (
    <div>
      <h1 className="display mb-6 text-[34px] md:mb-8 md:text-[44px]">Profilo</h1>
      <div className="grid gap-6 md:grid-cols-[350px_1fr] md:items-start">
        <div className="space-y-4">
          <section className="rounded-[20px] border border-fg/15 bg-panel/70 p-7 backdrop-blur">
            <div className="relative w-fit">
              <Avatar name={name} size={140} />
              <button type="button" aria-label="Modifica foto" onClick={() => setNotice('Modifica della foto disponibile presto.')}
                className="absolute left-1 top-1 grid size-9 place-items-center rounded-full bg-white text-ink shadow">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75zM20.7 7.04a1 1 0 0 0 0-1.41l-2.33-2.33a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75z" /></svg>
              </button>
            </div>
            <p className="mt-7 text-xs text-fg/80">Nominativo</p>
            <p className="text-[22px] font-medium">{name}</p>
            <p className="mt-4 text-xs text-fg/80">Email</p>
            <p className="break-all text-lg font-medium">{profile?.email || 'non ancora inserita'}</p>
            <button type="button" onClick={() => setNotice('Curriculum disponibile presto.')}
              className="display mt-6 flex h-11 w-full items-center justify-between rounded-lg bg-brand px-4 text-[20px] text-white">
              Curriculum <Chevron />
            </button>
          </section>
          {notice && <p role="status">{notice}</p>}
      {profile && <div>
        <button className="underline" onClick={async () => {
          if (!supabase) return
          const {error} = await supabase.auth.signInWithOtp({email: profile.email, options:{
            shouldCreateUser:false, emailRedirectTo:location.origin + '/app?recupera=1',
          }})
          setNotice(error?.message ?? 'Apri il link ricevuto via email per recuperare i certificati precedenti.')
        }}>Recupera certificati precedenti via email</button>
      </div>}
      {!profile && !companySession ? (
        <Link className="block rounded-full bg-lime p-3 text-center font-bold text-ink" to="/app">Accedi o registrati</Link>
      ) : confirm ? (
        <div role="alertdialog" className="space-y-2 rounded-2xl bg-white p-4 text-ink">
          <p className="text-sm">Vuoi uscire su questo dispositivo? I tuoi Boost resteranno nel profilo.</p>
          <div className="flex gap-2">
            <button onClick={async () => { const result = await supabase?.auth.signOut({scope:'local'}); if (result?.error) return setNotice(result.error.message); nav('/app') }} className="h-10 flex-1 rounded-full bg-red-600 font-bold text-white">Esci</button>
            <button onClick={() => setConfirm(false)} className="h-10 flex-1 rounded-full bg-black/10 font-bold">Annulla</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setConfirm(true)} className="h-11 w-full rounded-full border border-fg/40 font-semibold">Esci</button>
      )}
        </div>
        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Link to="/app/boosts" className="flex h-[106px] items-center justify-between rounded-[14px] bg-lime px-5 text-ink shadow-[0_4px_3.5px_#00000036]">
              <span><span className="display block text-[30px] leading-none">Boosts</span>
                <span className="mt-2 inline-flex items-center gap-2 rounded-md bg-white px-2 py-0.5 font-semibold"><img src="/figma/nav-boosts.png" alt="" className="h-4" />{boosts.length}</span></span>
              <Chevron />
            </Link>
            <Link to="/app/colloqui" className="flex h-[106px] items-center justify-between rounded-[14px] bg-brand px-5 text-white shadow-[0_4px_3.5px_#00000036]">
              <span><span className="display block text-[30px] leading-none">Colloqui</span>
                <span className="mt-2 inline-flex items-center gap-2 rounded-md bg-white/85 px-2 py-0.5 font-semibold text-brand"><img src="/figma/nav-colloqui.png" alt="" className="h-4" />{colloqui}</span></span>
              <Chevron />
            </Link>
          </div>
          <section className="overflow-hidden rounded-[14px] bg-lime shadow-[0_4px_3.5px_#00000036]">
            <div className="flex items-center justify-between px-5 py-3">
              <h2 className="display text-[30px] text-ink">Posizione</h2>
              <label className="relative flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 font-semibold text-ink">
                <img src="/figma/pin.png" alt="" className="h-5" />
                <span className="sr-only">Raggio di ricerca</span>
                <select value={km} onChange={(e) => setKm(Number(e.target.value))} className="cursor-pointer appearance-none bg-transparent pr-6 outline-none">
                  {RADII.map((r) => <option key={r} value={r}>{r} km</option>)}
                </select>
                <svg className="pointer-events-none absolute right-2" width="12" height="16" viewBox="0 0 12 16" fill="none" stroke="#0E8F6B" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m3 6 3-3 3 3M3 10l3 3 3-3" /></svg>
              </label>
            </div>
            <div className="relative h-44 overflow-hidden md:h-[296px]">
              <img src="/figma/map.png" alt="Mappa della zona di ricerca" className="size-full object-cover object-[49%_44%]" />
              <span aria-hidden="true" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-emerald-600/40 bg-emerald-300/20 shadow-[inset_0_0_24px_#0e8f6b33] transition-all"
                style={{ width: CIRCLE[km], height: CIRCLE[km] }} />
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
