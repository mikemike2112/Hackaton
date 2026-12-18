import { type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { playDemoQuiz } from '../../api/client'
import type { Boost, Job } from '../../../../shared/types'

export const IMG = '/figma/'

export function Ring({ pct, color = '#2547E7', size = 28 }: { pct: number; color?: string; size?: number }) {
  const r = 11, c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" role="img" aria-label={`${pct}%`} className="shrink-0">
      <circle cx="14" cy="14" r={r} fill="none" stroke="#d9d9d9" strokeWidth="3.5" />
      <circle cx="14" cy="14" r={r} fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round"
        strokeDasharray={`${(c * pct) / 100} ${c}`} transform="rotate(-90 14 14)" />
    </svg>
  )
}

export function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="flex h-12 items-center gap-3 rounded-full bg-white/90 px-4 shadow backdrop-blur">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2547E7" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
        <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
      </svg>
      <span className="sr-only">Cerca</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted" />
    </label>
  )
}

const COLORS = ['#2547E7', '#0E8F6B', '#C2410C', '#7C3AED', '#BE185D', '#0369A1']
export function Avatar({ name, size = 56 }: { name: string; size?: number }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?'
  const bg = COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length]
  return (
    <div aria-hidden="true" className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: bg, fontSize: size / 2.6 }}>{initials}</div>
  )
}

export const CATS = [
  { label: 'Ristorazione', img: 'cat-ristorazione.jpg', key: 'ristor' },
  { label: 'Elettricità', img: 'cat-elettricita.jpg', key: 'elettric' },
  { label: 'Sanità', img: 'cat-sanita.jpg', key: 'sanit' },
  { label: 'Informatica', img: 'cat-informatica.jpg', key: 'inform' },
  { label: 'Fitness', img: 'cat-5.jpg', key: 'fitness' },
  { label: 'Energia', img: 'cat-6.jpg', key: 'energia' },
]

export function CategoryRow({ active, onPick }: { active: string; onPick: (key: string) => void }) {
  return (
    <div className="fade-x no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-1 md:mx-0 md:grid md:grid-cols-6 md:overflow-visible md:px-0">
      {CATS.map((c) => (
        <button key={c.key} type="button" aria-pressed={active === c.key} onClick={() => onPick(active === c.key ? '' : c.key)}
          className={`w-[89px] shrink-0 overflow-hidden rounded-[9px] bg-white text-left md:w-auto ${active === c.key ? 'ring-2 ring-lime' : ''}`}>
          <img src={IMG + c.img} alt="" className="h-[44px] w-full object-cover md:h-20" loading="lazy" />
          <span className="block py-1 text-center text-xs font-semibold text-sky md:text-sm">{c.label}</span>
        </button>
      ))}
    </div>
  )
}

export function jobPhoto(j: Job, i = 0) {
  const t = `${j.title} ${j.sector ?? ''}`.toLowerCase()
  if (/camerier|sala|ristor/.test(t)) return 'job-cameriere.jpg'
  if (/cuoc|cucina|chef/.test(t)) return 'job-aiutocuoco.jpg'
  if (/elettric|fotovolt|energia|install/.test(t)) return 'job-elettricista.jpg'
  if (/commess|vendit|negozio/.test(t)) return 'job-commesso.jpg'
  return ['job-commesso.jpg', 'job-cameriere.jpg', 'job-aiutocuoco.jpg', 'job-elettricista.jpg'][i % 4]
}

const STATUS = { pending: 'Richiesta inviata', accepted: 'Accettata', declined: 'Rifiutata' }

// tested = test già aperto da questo dispositivo (portafoglio): il pulsante lo riprende
export function JobCard({ job, index, onApply, tested }: { job: Job; index: number; onApply: (j: Job) => void; tested?: boolean }) {
  const photo = job.photo ?? 0
  const cols = photo >= 12 ? 3 : 4
  const rows = photo >= 12 ? 2 : 3
  const tile = photo % 12
  const ok = job.matching_codes.length > 0
  const pct = ok ? 100 : 10 + ((job.id.length * 7 + index * 9) % 21)
  const st = job.request_status
  const nav = useNavigate()
  const interactive = job.photo === -1
  return (
    <article className="flex h-[322px] w-[137px] shrink-0 flex-col overflow-hidden rounded-[10px] bg-white shadow-[0_4px_4.5px_#00000057] md:h-[360px] md:w-auto">
      <div className="relative h-[54%] shrink-0 md:h-[52%]">
        {job.photo === -1 ? (
          // senza foto (azienda del quiz interattivo): si riconosce subito
          <div className="flex h-full w-full items-center justify-center bg-lime p-3 text-center"><span className="display text-lg leading-tight text-ink">Quiz interattivo</span></div>
        ) : job.photo != null ? (
          <div className="relative h-full w-full overflow-hidden [container-type:size]">
            <div className="absolute left-1/2 top-1/2 aspect-square w-[max(101cqw,101cqh)] -translate-x-1/2 -translate-y-1/2" style={{
              backgroundImage: 'url(' + IMG + (photo >= 12 ? 'demo-ruoli.png)' : 'demo-aziende.png)'),
              backgroundSize: cols * 100 + '% ' + rows * 100 + '%',
              backgroundPosition: ((tile % cols) * 100 / (cols - 1)) + '% ' + (Math.floor(tile / cols) * 100 / (rows - 1)) + '%',
            }} />
          </div>
        ) : <img src={IMG + jobPhoto(job, index)} alt="" className="h-full w-full object-cover shadow-[inset_0_-20px_20px_-10px_#0006]" loading="lazy" />}
        {job.photo != null && <span className="absolute inset-x-0 bottom-0 bg-black/70 px-2 py-1 text-xs text-white">{job.company_name}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-0.5 p-2 text-ink md:gap-1 md:p-3">
        <div className="flex items-start gap-1">
          <h3 className="line-clamp-2 flex-1 text-[14px] font-semibold leading-tight md:text-base">{job.title}</h3>
          <Ring pct={pct} size={22} />
        </div>
        <p className="line-clamp-2 text-xs font-light leading-snug md:text-sm"><b className="font-semibold">Richiede:</b> {job.requirements ?? job.accepted_boosts.map((b) => b.title).join(', ')}</p>
        <p className="flex items-center gap-1 text-[13px] font-light md:text-sm"><img src={IMG + 'pin.png'} alt="" className="h-3" />{job.city ?? '—'}</p>
        <button type="button" onClick={() => job.preview ? window.alert('azienda di prova con nessun quiz configurato')
          : interactive ? playDemoQuiz(job.id).then((r) => nav(`/t/${r.token}`), (e: Error) => window.alert(e.message))
          : onApply(job)}
          className={`mt-auto h-7 rounded-[5px] md:h-9 text-[13px] font-bold ${job.preview ? 'border border-brand bg-transparent text-brand' : 'bg-brand text-white disabled:bg-brand/40'}`}>
          {interactive ? 'Gioca il quiz' : st ? STATUS[st] : ok ? 'Candidati' : tested ? 'Riprendi test' : 'Fai il test'}
        </button>
      </div>
    </article>
  )
}

export function dm(iso: string) {
  const d = new Date(iso)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function BoostCard({ boost }: { boost: Boost }) {
  return (
    <div>
      <p className="display-reg mb-1 text-xl text-fg">{dm(boost.issued_at)}</p>
      <article className="flex h-[120px] overflow-hidden rounded-[20px] bg-white">
        <img src={IMG + 'boost.png'} alt="" className="w-[36%] object-cover" />
        <div className="flex min-w-0 flex-1 flex-col p-3 text-ink">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-2 text-base font-semibold leading-tight">{boost.title}</h3>
              <p className="truncate text-xs font-light">{boost.company_name}{boost.sector ? ` · ${boost.sector}` : ''}</p>
            </div>
            <div className="flex flex-col items-end text-xs">
              <span className="flex items-center gap-1"><img src={IMG + 'heart-dark.svg'} alt="" className="h-3" />{boost.score}%</span>
              <span className="flex items-center gap-1"><img src={IMG + 'people.png'} alt="" className="h-3" />1</span>
            </div>
          </div>
          <a href={`/cert/${encodeURIComponent(boost.code)}`} className="mt-auto flex h-8 items-center justify-center gap-1 rounded-[9px] bg-lime text-sm font-bold text-ink">
            <img src={IMG + 'download.png'} alt="" className="h-4" />Scarica
          </a>
        </div>
      </article>
    </div>
  )
}

// Schede: fila scorrevole sul telefono, griglia da tablet in su
export function CardRow({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={`fade-x no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:gap-5 md:overflow-visible md:px-0 ${wide ? 'md:grid-cols-[repeat(auto-fill,minmax(280px,1fr))]' : 'md:grid-cols-[repeat(auto-fill,minmax(200px,1fr))]'}`}>
      {children}
    </div>
  )
}

export function Section({ title, light, children }: { title: string; light?: boolean; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className={`text-2xl text-fg ${light ? 'font-light' : 'font-semibold'}`}>{title}</h2>
      {children}
    </section>
  )
}

export const input = 'w-full rounded-full bg-white shadow px-4 py-3 text-base text-ink outline-none placeholder:text-muted focus:ring-2 focus:ring-lime'

// Banner "Il tuo futuro è la nostra impresa" (testo del design Figma) senza l'immagine originale, che conteneva un marchio reale
export function FutureBanner({ wide }: { wide?: boolean }) {
  return (
    <div className={`relative flex aspect-[3/2] w-full items-end overflow-hidden rounded-[20px] bg-[url(/figma/wallpaper.jpg)] bg-cover bg-center p-6 shadow-lg ${wide ? 'md:aspect-[4/1]' : ''}`}>
      <img src={`${IMG}nav-boosts.png`} alt="" className="absolute right-4 top-4 w-24 opacity-90 invert" />
      <p className="display text-3xl leading-tight text-white sm:text-4xl">Il tuo futuro è la nostra impresa</p>
    </div>
  )
}
