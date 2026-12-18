// Il profilo arriva da Supabase. Solo i token per riprendere i test restano sul dispositivo.
type Candidate = {id:string; name:string; email:string}
let active: Candidate | null = null
export function setActiveCandidate(value: Candidate | null) { active = value }
export const getName = () => active?.name ?? ''
export const getEmail = () => active?.email ?? ''
const testKey = () => 'candidate:tests:' + active?.id
export function getTests(): Record<string, string> {
  if (!active) return {}
  try {
    const p = JSON.parse(localStorage.getItem(testKey()) ?? '{}')
    return p && typeof p === 'object' && !Array.isArray(p) ? p : {}
  } catch { return {} }
}
export const addTest = (positionId: string, token: string) => {
  if (!active) return
  try { localStorage.setItem(testKey(), JSON.stringify({ ...getTests(), [positionId]: token })) } catch { /* ignora */ }
}
