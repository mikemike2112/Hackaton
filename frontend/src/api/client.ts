import type {
  Answer, Boost, CandidateTest, Certificate, Company, EnergyReading, EnergyState, InterviewRequest, InterviewStatus, Job, Message,
  Plan, Position, ResultRow, SubmitResult, Test,
} from '../../../shared/types'
import { supabase } from '../lib/supabase'

// Sempre il backend vero (Supabase), niente dati finti: le chiamate passano dal proxy /api di vite (vite.config.ts),
// così funzionano da qualsiasi dispositivo che apre il frontend.
const BASE = '/api'

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const session = supabase ? (await supabase.auth.getSession()).data.session : null
  const file = body instanceof Blob // upload video: il file va com'è, col suo tipo
  // timeout: una richiesta bloccata non deve bloccare il player (salvataggi in serie); un video ha bisogno di più tempo
  const res = await fetch(BASE + path, {
    method,
    signal: AbortSignal.timeout(file ? 180_000 : 15_000),
    headers: {
      ...(body !== undefined && { 'Content-Type': file ? body.type : 'application/json' }),
      ...(session && { Authorization: `Bearer ${session.access_token}` }),
    },
    body: body === undefined ? undefined : file ? body : JSON.stringify(body),
  }).catch((e: unknown) => {
    throw new Error(e instanceof DOMException && e.name === 'TimeoutError' ? 'Il server non risponde, riprova.' : 'Connessione assente, riprova.')
  })
  const data = await res.json().catch(() => null)
  if (!res.ok || data === null) {
    // status sull'errore: serve a distinguere es. 404 "azienda non registrata"
    throw Object.assign(new Error(data?.error ?? `Errore ${res.status}: risposta non JSON`), { status: res.status })
  }
  return data as T
}

export const health = () => call<{ ok: true }>('GET', '/health')

export const createCompany = (b: { name: string; vat: string; ateco: string; plan: Plan }) =>
  call<Company>('POST', '/companies', b)
export const getMyCompany = () => call<Company>('GET', '/companies/me')
// pagamento simulato: passa al piano Platform + Pack
export const upgradePlan = () => call<Company>('POST', '/companies/me/upgrade')

export const listTests = () => call<Test[]>('GET', '/tests')
export const createTest = (b: Omit<Test, 'id' | 'company_id'>) =>
  call<Test>('POST', '/tests', b)
export const updateTest = (id: string, b: Omit<Test, 'id' | 'company_id'>) => call<Test>('PATCH', `/tests/${id}`, b)
export const deleteTest = (id: string) => call<{ ok: true }>('DELETE', `/tests/${id}`)
// video delle domande: path nel bucket privato + anteprima firmata (scade in 2 ore)
export const uploadVideo = (file: File) => call<{ path: string; url: string | null }>('POST', '/media', file)
export const videoUrl = (path: string) => call<{ url: string }>('GET', `/media/url?path=${encodeURIComponent(path)}`)
export const buyCatalogTest = (id: string) =>
  call<Test>('POST', `/catalog/${id}/buy`)

export const listPositions = () => call<Position[]>('GET', '/positions')
export const createPosition = (b: { title: string; test_id: string; accepted_boosts: string[]; requirements?: string; city?: string }) =>
  call<Position>('POST', '/positions', b)
// N link anonimi: nessuna email, il nome lo scrive il candidato all'inizio del test
export const createInvites = (positionId: string, b: { count: number; expires_in_h?: number }) =>
  call<{ email: string; link: string }[]>('POST', `/positions/${positionId}/invites`, b)
export const getResults = (positionId: string) =>
  call<ResultRow[]>('GET', `/positions/${positionId}/results`)

export const adminListCompanies = (status = 'pending_review') =>
  call<Company[]>('GET', `/admin/companies?status=${status}`)
export const adminSetCompanyStatus = (id: string, status: Company['status'], reject_reason?: string) =>
  call<Company>('PATCH', `/admin/companies/${id}`, { status, reject_reason })

export const getCandidateTest = (token: string) =>
  call<CandidateTest>('GET', `/attempts/${token}`)
export const startAttempt = (token: string, name: string) =>
  call<{ started_at: string; deadline: string }>('POST', `/attempts/${token}/start`, { name })
export const saveAnswer = (token: string, question_id: string, answer: Answer) =>
  call<{ ok: true }>('PATCH', `/attempts/${token}/answers`, { question_id, answer })
export const tabSwitch = (token: string) =>
  call<{ ok: true }>('POST', `/attempts/${token}/tab-switch`)
export const submitAttempt = (token: string) =>
  call<SubmitResult>('POST', `/attempts/${token}/submit`)
// pubblico, senza auth
export const getCertificate = (code: string) =>
  call<Certificate>('GET', `/certificates/${code}`)

export const getEnergy = () => call<EnergyState>('GET', '/energy')
export const setCloud = (on: boolean) =>
  call<EnergyState>('POST', '/energy/cloud', { on })
export const getEnergyHistory = (hours: number) => call<EnergyReading[]>('GET', `/energy/history?hours=${hours}`)

// --- Boost e candidato (nessun account: ci si identifica coi codici del portafoglio) ---
const q = (codes: string[]) => encodeURIComponent(codes.join(','))

export const getBoosts = (codes: string[]) =>
  codes.length ? call<Boost[]>('GET', `/boosts?codes=${q(codes)}`) : Promise.resolve<Boost[]>([])

// senza codici le posizioni sono comunque visibili (solo non candidabili)
export const getJobs = (codes: string[]) => call<Job[]>('GET', `/jobs?codes=${q(codes)}`)

export const requestInterview = (b: { position_id: string; cert_code: string; email: string; message?: string }) =>
  call<InterviewRequest>('POST', '/interview-requests', b)

// Accedi da un altro dispositivo: email + un codice certificato → nome e tutti i codici di quell'email
export const loginCandidate = (b: { email: string; code: string }) =>
  call<{ name: string; email: string; codes: string[] }>('POST', '/candidates/login', b)

// candidatura con test: apre il tentativo e torna il token del player /t/:token
export const applyToJob = (positionId: string, b: { name: string; email: string }) =>
  call<{ token: string }>('POST', `/jobs/${positionId}/apply`, b)

export const getMessages = (codes: string[]) =>
  codes.length ? call<Message[]>('GET', `/messages?codes=${q(codes)}`) : Promise.resolve<Message[]>([])

export const getPositionRequests = (positionId: string) =>
  call<InterviewRequest[]>('GET', `/positions/${positionId}/requests`)
export const setRequestStatus = (id: string, status: InterviewStatus) =>
  call<InterviewRequest>('PATCH', `/interview-requests/${id}`, { status })
