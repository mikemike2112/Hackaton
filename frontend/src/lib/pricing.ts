import type { Plan } from '../../../shared/types'

// Boost Business Plan, pp. 5 e 7. La demo anticipa le tariffe di lancio.
export const dailyAdMinimum = 10
export const rates = {
  2027: { standard: 49, pro: 59, custom: 299, update: 199 },
  2028: { standard: 79, pro: 99, custom: 399, update: 249 },
}
export const currentYear = new Date().getFullYear() >= 2028 ? 2028 : 2027
export const plans = { standard: 'Standard', pro: 'Pro' } satisfies Record<Plan, string>
export function planLabel(plan: Plan, year: keyof typeof rates = currentYear) {
  const monthly = rates[year][plan]
  return `${plans[plan]} · ${monthly} €/mese o ${monthly * 10} €/anno`
}
