import { Link, NavLink } from 'react-router-dom'
import ThemeToggle from '../ThemeToggle'

const TABS = [
  { to: '/app', label: 'Home', icon: 'nav-home', on: 'nav-home-on', end: true },
  { to: '/app/colloqui', label: 'Colloqui', icon: 'nav-colloqui', on: 'nav-colloqui-on' },
  { to: '/app/boosts', label: 'Boosts', icon: 'nav-boosts', on: 'nav-boosts' },
  { to: '/app/messaggi', label: 'Messaggi', icon: 'nav-messaggi', on: 'nav-messaggi' },
  { to: '/app/profilo', label: 'Profilo', icon: 'nav-profilo', on: 'nav-profilo-on' },
]

export default function TabBar() {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center bg-gradient-to-t from-veil via-veil/70 to-transparent px-3 pb-3 pt-10 md:sticky md:bottom-auto md:top-3 md:bg-none md:p-0 md:px-3">
      <nav aria-label="Navigazione" className="pointer-events-auto flex w-full max-w-[354px] gap-0.5 rounded-full bg-glass p-1 shadow-[0_2px_20px_#0000001a] backdrop-blur-md md:max-w-6xl md:items-center md:gap-1 md:p-2">
        <Link to="/" className="display mr-auto hidden pl-4 text-lg text-fg md:block">CLAUDERS</Link>
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end}
            className={({ isActive }) => `flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 md:flex-none md:flex-row md:gap-2 md:px-4 md:py-2 ${isActive ? 'bg-lime' : 'bg-transparent md:hover:bg-fg/10'}`}>
            {({ isActive }) => (
              <>
                <img src={`/figma/${isActive ? t.on : t.icon}.png`} alt="" className={`h-5 w-auto object-contain ${isActive ? '' : 'dark:invert'}`} />
                <span className={`text-[11px] font-medium md:text-sm ${isActive ? 'text-ink' : 'text-fg'}`}>{t.label}</span>
              </>
            )}
          </NavLink>
        ))}
        <span className="hidden md:block"><ThemeToggle /></span>
      </nav>
    </div>
  )
}
