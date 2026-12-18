// Tema in <html data-theme>: index.html parte scuro (design Figma), qui si riprende la scelta salvata.
const KEY = 'theme'

const apply = (t: string) => { document.documentElement.dataset.theme = t }

try { if (localStorage.getItem(KEY) === 'light') apply('light') } catch { /* storage bloccato: resta scuro */ }

export function toggleTheme() {
  const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'
  apply(t)
  try { localStorage.setItem(KEY, t) } catch { /* vale solo per questa pagina */ }
}