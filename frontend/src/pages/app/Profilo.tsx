import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Avatar } from '../../components/app/ui'
import { supabase } from '../../lib/supabase'
import { useApp } from './useApp'

function Big({ title, color, h, chip, children, disabled }: { title: string; color: string; h: number; chip?: ReactNode; children?: ReactNode; disabled?: boolean }) {
  const dark = color === 'bg-brand' // design: testo e freccia bianchi sul blu, neri sul lime
  return (
    <div className={`flex items-center justify-between rounded-[17px] px-5 shadow-[0_4px_3.5px_#00000036] ${color} ${disabled ? 'opacity-60' : ''}`} style={{ minHeight: h }}>
      <span className={`display text-[28px] ${dark ? 'text-white' : 'text-ink'}`}>{title}</span>
      <span className="flex items-center gap-2">
        {chip && <span className="flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-sm font-semibold text-ink">{chip}</span>}
        <img src="/figma/arrow.png" alt="" className={`h-8 ${dark ? 'invert' : ''}`} />
      </span>
      {children}
    </div>
  )
}

export default function Profilo() {
  const { boosts, jobs, profile, companySession } = useApp()
  const nav = useNavigate()
  const [confirm, setConfirm] = useState(false)
  const [notice, setNotice] = useState('')
  const name = profile?.name || boosts[0]?.candidate_name || 'Candidato'
  const colloqui = jobs.filter((j) => j.request_status).length

  return (
    <div className="space-y-6 md:grid md:grid-cols-[280px_1fr] md:grid-rows-[auto_1fr] md:items-start md:gap-x-10">
      <div className="flex flex-col items-center gap-4">
        <Avatar name={name} size={150} />
        <div className="w-full space-y-3">
          <div><p className="text-sm font-light text-fg/80">Nominativo</p><p className="text-lg font-semibold">{name}</p></div>
          <div><p className="text-sm font-light text-fg/80">Email</p><p className="text-lg font-semibold">{profile?.email || 'non ancora inserita'}</p></div>
        </div>
      </div>
      <div className="space-y-3 md:row-span-2">
        <Big title="Curriculum" color="bg-brand" h={45} chip={<span>presto</span>} disabled />
        <Link className="block" to="/app/boosts"><Big title="Boosts" color="bg-lime" h={92} chip={<><img src="/figma/nav-boosts.png" alt="" className="h-4 w-auto" />{boosts.length}</>} /></Link>
        <Link className="block" to="/app/colloqui"><Big title="Colloqui" color="bg-brand" h={92} chip={<><img src="/figma/nav-colloqui.png" alt="" className="h-4" />{colloqui}</>} /></Link>
        <div className="overflow-hidden rounded-[17px] bg-lime shadow-[0_4px_3.5px_#00000036]">
          <div className="flex items-center justify-between px-5 py-4">
            <span className="display text-[28px] text-ink">Posizione demo</span>
            <span className="flex items-center gap-2"><span className="flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-sm font-semibold text-ink"><img src="/figma/pin.png" alt="" className="h-4" />40 km</span><img src="/figma/arrow.png" alt="" className="h-8" /></span>
          </div>
          <img src="/figma/map.png" alt="Mappa" className="h-28 w-full rounded-b-[17px] object-cover md:h-56" />
        </div>
      </div>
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
  )
}
