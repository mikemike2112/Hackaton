import { Link, NavLink } from 'react-router-dom'
import ThemeToggle from '../ThemeToggle'
import { TABS } from './tabs'
import { Avatar } from './ui'

// Menu laterale desktop (da md in su); su mobile resta la TabBar in basso.
export default function Sidebar({ name }: { name: string | null }) {
  return (
    <aside className="fixed inset-y-6 left-6 z-30 hidden w-[222px] flex-col rounded-[22px] border border-fg/15 bg-panel/70 p-5 backdrop-blur-md md:flex">
      <p className="display border-b border-fg/15 pb-4 text-[17px]">Menu principale</p>
      <div className="flex items-center gap-3 border-b border-fg/15 py-5">
        {name ? <>
          <Avatar name={name} size={44} />
          <div className="min-w-0"><p className="truncate font-medium">{name}</p><p className="text-xs text-fg/70">Account</p></div>
        </> : <Link to="/app/profilo" className="font-medium underline">Accedi o registrati</Link>}
      </div>
      <p className="mb-2 mt-6 text-[11px] font-medium tracking-[0.2em] text-fg/70">NAVIGAZIONE</p>
      <nav aria-label="Menu principale" className="space-y-1">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end}
            className={({ isActive }) => `flex items-center gap-4 rounded-xl px-4 py-3 ${isActive ? 'bg-lime font-semibold text-ink' : 'hover:bg-fg/10'}`}>
            {({ isActive }) => <>
              <img src={`/figma/${isActive ? t.on : t.icon}.png`} alt="" className={`h-5 w-6 object-contain ${isActive ? '' : 'dark:invert'}`} />
              {t.label}
              {isActive && <span aria-hidden="true" className="ml-auto size-1.5 rounded-full bg-ink" />}
            </>}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto"><ThemeToggle /></div>
    </aside>
  )
}
