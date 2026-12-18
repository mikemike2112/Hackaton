import { useEffect, useState } from 'react'
import type { Message } from '../../../../shared/types'
import { getMessages } from '../../api/client'
import { Avatar } from '../../components/app/ui'
import { useApp } from './AppLayout'

const hm = (iso: string) => new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })

export default function Messaggi() {
  const { codes } = useApp()
  const [msgs, setMsgs] = useState<Message[]>([])
  const [open, setOpen] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => { (codes.length ? getMessages() : Promise.resolve([])).then(setMsgs).catch((e: Error) => setErr(e.message)) }, [codes])

  const byCo = new Map<string, Message[]>()
  for (const m of [...msgs].sort((a, b) => a.sent_at.localeCompare(b.sent_at))) byCo.set(m.company_name, [...(byCo.get(m.company_name) ?? []), m])

  // telefono: lista oppure chat; da tablet in su: affiancate
  const chat = open ? (
      <section className="space-y-4 md:rounded-[20px] md:bg-glass md:p-6 md:backdrop-blur">
        <button onClick={() => setOpen('')} className="flex items-center gap-2 text-sm md:hidden"><img src="/figma/arrow.png" alt="" className="h-5 rotate-180 dark:invert" />Indietro</button>
        <h2 className="display text-[28px] leading-tight">{open}</h2>
        <div className="space-y-2">
          {(byCo.get(open) ?? []).map((m) => (
            <div key={m.id} className={`flex ${m.from_company ? 'justify-start' : 'justify-end'}`}>
              <div className={`max-w-[80%] rounded-[22px] px-4 py-2 text-[13px] ${m.from_company ? 'rounded-tl-none bg-white text-brand' : 'rounded-tr-none bg-lime text-ink'}`}>
                {m.body}<span className="mt-1 block text-right text-xs opacity-70">{hm(m.sent_at)}</span>
              </div>
            </div>
          ))}
        </div>
        <p className="text-sm text-fg/70">Demo: chat non in tempo reale.</p>
      </section>
  ) : byCo.size > 0 && (
    <p className="hidden rounded-[20px] bg-glass p-6 text-center text-fg/70 md:block">Scegli una conversazione.</p>
  )

  return (
    <div className="md:grid md:grid-cols-[2fr_3fr] md:items-start md:gap-8">
    <div className={`space-y-6 ${open ? 'hidden md:block' : ''}`}>
      <h1 className="display text-[32px] leading-tight">Messaggi</h1>
      {err && <p role="alert" className="text-sm text-danger">{err}</p>}
      {byCo.size === 0 && <p className="text-sm text-fg/70">Nessun messaggio. Quando un’azienda risponde alla tua richiesta lo trovi qui.</p>}
      <ul className="space-y-4">
        {[...byCo.entries()].map(([co, list]) => {
          const last = list[list.length - 1]
          const unread = list.filter((m) => m.from_company).length
          return (
            <li key={co}>
              <button onClick={() => setOpen(co)} className="flex w-full items-center gap-4 text-left">
                <Avatar name={co} size={72} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xl font-semibold">{co}</p>
                  <div className="mt-1 flex items-end gap-2 rounded-[24px] rounded-tl-none bg-white px-4 py-2 text-ink">
                    <p className="line-clamp-2 flex-1 text-[13px] font-light text-brand">{last.body}</p>
                    <span className="text-xs">{hm(last.sent_at)}</span>
                  </div>
                </div>
                <span aria-label={`${unread} messaggi`} className="flex h-6 min-w-6 items-center justify-center rounded-full bg-brand px-1 text-xs font-bold text-white">{unread}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
    {chat}
    </div>
  )
}
