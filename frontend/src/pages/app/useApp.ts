import { useOutletContext } from 'react-router-dom'
import type { Boost, Job } from '../../../../shared/types'

export type Profile = { id: string; name: string; email: string }
export type AppCtx = {
  profile: Profile | null
  codes: string[]; boosts: Boost[]; jobs: Job[]; loading: boolean; error: string
  companySession: boolean // sessione aziendale attiva: il form candidato non ha senso
  reload: () => void
}
export const useApp = () => useOutletContext<AppCtx>()
