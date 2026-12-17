// Il candidato non ha account: la sua identità è il "portafoglio" dei codici certificato, nel browser.
const CODES = 'boosts:codes'
const EMAIL = 'candidate:email'

export function getCodes(): string[] {
  try {
    const p = JSON.parse(localStorage.getItem(CODES) ?? '[]')
    return Array.isArray(p) ? p.filter((c): c is string => typeof c === 'string') : []
  } catch { return [] }
}
const save = (codes: string[]) => { try { localStorage.setItem(CODES, JSON.stringify(codes)) } catch { /* storage bloccato */ } }

export function addCode(code: string) {
  const c = code.trim().toUpperCase()
  if (c && !getCodes().includes(c)) save([...getCodes(), c])
}
export const removeCode = (code: string) => save(getCodes().filter((c) => c !== code))
export const getEmail = () => { try { return localStorage.getItem(EMAIL) ?? '' } catch { return '' } }
export const setEmail = (e: string) => { try { localStorage.setItem(EMAIL, e) } catch { /* ignora */ } }
export function clearWallet() {
  try { localStorage.removeItem(CODES); localStorage.removeItem(EMAIL) } catch { /* ignora */ }
}
