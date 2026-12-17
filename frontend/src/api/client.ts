import type {
  Answer, Boost, CandidateTest, Certificate, Company, EnergyReading, EnergyState, InterviewRequest, InterviewStatus, Job, Message,
  Plan, Position, ResultRow, SubmitResult, Test,
} from '../../../shared/types'
import { supabase } from '../lib/supabase'
import boosts from '../mocks/boosts.json'
import candidateTest from '../mocks/candidate-test.json'
import certificate from '../mocks/certificate.json'
import company from '../mocks/company.json'
import jobs from '../mocks/jobs.json'
import messages from '../mocks/messages.json'
import requests from '../mocks/requests.json'
import energy from '../mocks/energy.json'
import positions from '../mocks/positions.json'
import results from '../mocks/results.json'
import tests from '../mocks/tests.json'

// VITE_API_URL dice solo se c'è un backend: le chiamate passano sempre dal proxy /api di vite (vite.config.ts),
// così funzionano da qualsiasi dispositivo che apre il frontend. Senza VITE_API_URL (es. .env mancante) → mock.
const BASE = import.meta.env.VITE_API_URL ? '/api' : undefined
export const MOCKS = import.meta.env.VITE_USE_MOCKS === 'true' || !BASE

async function call<T>(method: string, path: string, body?: unknown, mock?: unknown): Promise<T> {
  if (MOCKS) return mock as T
  const session = supabase ? (await supabase.auth.getSession()).data.session : null
  // timeout: una richiesta bloccata non deve bloccare il player (salvataggi in serie)
  const res = await fetch(BASE + path, {
    method,
    signal: AbortSignal.timeout(15_000),
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(session && { Authorization: `Bearer ${session.access_token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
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

export const health = () => call<{ ok: true }>('GET', '/health', undefined, { ok: true })

export const createCompany = (b: { name: string; vat: string; ateco: string; plan: Plan }) =>
  call<Company>('POST', '/companies', b, company)
export const getMyCompany = () => call<Company>('GET', '/companies/me', undefined, company)

export const listTests = () => call<Test[]>('GET', '/tests', undefined, tests)
export const createTest = (b: Omit<Test, 'id' | 'company_id'>) =>
  call<Test>('POST', '/tests', b, { ...tests[0], ...b })
export const buyCatalogTest = (id: string) =>
  // mock come il backend: copia nell'azienda con id nuovo
  call<Test>('POST', `/catalog/${id}/buy`, undefined,
    { ...(tests.find((t) => t.id === id) ?? tests[0]), id: `${id}-copy`, company_id: company.id, price: null })

export const listPositions = () => call<Position[]>('GET', '/positions', undefined, positions)
export const createPosition = (b: { title: string; test_id: string; accepted_boosts: string[]; requirements?: string; city?: string }) =>
  call<Position>('POST', '/positions', b,
    { id: 'p-new', company_id: company.id, title: b.title, test_id: b.test_id, accepted_boosts: b.accepted_boosts, requirements: b.requirements ?? null, city: b.city ?? null })
// N link anonimi: nessuna email, il nome lo scrive il candidato all'inizio del test
export const createInvites = (positionId: string, b: { count: number; expires_in_h?: number }) =>
  call<{ email: string; link: string }[]>('POST', `/positions/${positionId}/invites`, b,
    Array.from({ length: b.count }, (_, i) => ({ email: '', link: `${location.origin}/t/mock-token-${i + 1}` })))
export const getResults = (positionId: string) =>
  call<ResultRow[]>('GET', `/positions/${positionId}/results`, undefined, results)

export const adminListCompanies = (status = 'pending_review') =>
  call<Company[]>('GET', `/admin/companies?status=${status}`, undefined, [{ ...company, status: 'pending_review' }])
export const adminSetCompanyStatus = (id: string, status: Company['status'], reject_reason?: string) =>
  call<Company>('PATCH', `/admin/companies/${id}`, { status, reject_reason },
    { ...company, id, status, reject_reason: reject_reason ?? null })

export const getCandidateTest = (token: string) =>
  call<CandidateTest>('GET', `/attempts/${token}`, undefined, candidateTest)
export const startAttempt = (token: string, name: string) =>
  call<{ started_at: string; deadline: string }>('POST', `/attempts/${token}/start`, { name },
    { started_at: new Date().toISOString(), deadline: new Date(Date.now() + 600_000).toISOString() })
export const saveAnswer = (token: string, question_id: string, answer: Answer) =>
  call<{ ok: true }>('PATCH', `/attempts/${token}/answers`, { question_id, answer }, { ok: true })
export const tabSwitch = (token: string) =>
  call<{ ok: true }>('POST', `/attempts/${token}/tab-switch`, undefined, { ok: true })
export const submitAttempt = (token: string) =>
  call<SubmitResult>('POST', `/attempts/${token}/submit`, undefined,
    { submitted_at: new Date().toISOString(), passed: true, cert_code: 'CLD-2026-7F3A9C' })
// pubblico, senza auth
export const getCertificate = (code: string) =>
  call<Certificate>('GET', `/certificates/${code}`, undefined, certificate)

export const getEnergy = () => call<EnergyState>('GET', '/energy', undefined, energy)
export const setCloud = (on: boolean) =>
  call<EnergyState>('POST', '/energy/cloud', { on }, { ...energy, mode: on ? 'FAILOVER' : 'SOLAR' })
export const getEnergyHistory = (hours: number) =>
  call<EnergyReading[]>('GET', `/energy/history?hours=${hours}`, undefined,
    // mock: curva solare finta, una lettura ogni 30 minuti
    Array.from({ length: hours * 2 }, (_, i) => {
      const t = new Date(Date.now() - (hours * 2 - 1 - i) * 1_800_000)
      const h = t.getHours() + t.getMinutes() / 60
      const pv_w = Math.max(0, Math.round(3200 * Math.sin(((h - 6) / 14) * Math.PI)))
      return { ts: t.toISOString(), pv_w, battery_pct: 60, load_w: 450, mode: pv_w > 500 ? 'SOLAR' : 'ECO' } as EnergyReading
    }))

// --- Boost e candidato (nessun account: ci si identifica coi codici del portafoglio) ---
const q = (codes: string[]) => encodeURIComponent(codes.join(','))

export const getBoosts = (codes: string[]) =>
  codes.length ? call<Boost[]>('GET', `/boosts?codes=${q(codes)}`, undefined, boosts.filter((b) => codes.includes(b.code))) : Promise.resolve<Boost[]>([])

const requested: Record<string, InterviewStatus> = {} // mock: richieste inviate in questa sessione
export const getJobs = (codes: string[]) => {
  const mine = boosts.filter((b) => codes.includes(b.code))
  const mock: Job[] = jobs.map((j) => ({
    ...j,
    matching_codes: mine.filter((b) => j.accepted_boosts.some((a) => a.id === b.boost_id)).map((b) => b.code),
    request_status: requested[j.id] ?? null,
  }))
  // senza codici le posizioni sono comunque visibili (solo non candidabili)
  return call<Job[]>('GET', `/jobs?codes=${q(codes)}`, undefined, mock)
}

export const requestInterview = (b: { position_id: string; cert_code: string; email: string; message?: string }) => {
  requested[b.position_id] = 'pending'
  return call<InterviewRequest>('POST', '/interview-requests', b, {
    id: `r-${Date.now()}`, position_id: b.position_id, position_title: jobs.find((j) => j.id === b.position_id)?.title ?? '',
    cert_code: b.cert_code, boost_title: boosts.find((x) => x.code === b.cert_code)?.title ?? '',
    candidate_name: boosts[0].candidate_name, email: b.email, message: b.message ?? null, status: 'pending', created_at: new Date().toISOString(),
  })
}

export const getMessages = (codes: string[]) =>
  codes.length ? call<Message[]>('GET', `/messages?codes=${q(codes)}`, undefined, messages) : Promise.resolve<Message[]>([])

export const getPositionRequests = (positionId: string) =>
  call<InterviewRequest[]>('GET', `/positions/${positionId}/requests`, undefined, requests)
export const setRequestStatus = (id: string, status: InterviewStatus) =>
  call<InterviewRequest>('PATCH', `/interview-requests/${id}`, { status }, { ...requests[0], id, status })
