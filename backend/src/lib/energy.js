// Inverter SIMULATO per la demo (D11): stato calcolato al volo; il collector lo scrive ogni 30 s
// nel DB energia locale (SQLite, lib/energyStore.js), separato da Supabase.
// ponytail: inverter simulato → in produzione lettura Modbus/SunSpec al posto di getEnergyState().
import { insertReading, prune, solarShare } from './energyStore.js';

let cloudSince = null; // ms epoch da quando è attiva la "nuvola"; null = sole

export const setCloud = (on) => { cloudSince = on ? (cloudSince ?? Date.now()) : null; };

export function getEnergyState(now = new Date()) {
  const h = now.getHours() + now.getMinutes() / 60;
  // curva solare 6-20, minimo 900 W così la demo resta SOLAR anche di sera
  const sun = Math.max(900, 3000 * Math.max(0, Math.sin((Math.PI * (h - 6)) / 14)));
  const load_w = 400 + Math.round(Math.random() * 100 - 50);
  let pv_w = sun, battery_pct = 85, mode = 'SOLAR', solar_share_pct = 87;
  if (cloudSince) {
    const t = Math.min(1, (now.getTime() - cloudSince) / 60000); // batteria 60 → 10 % in 60 s
    pv_w = sun * 0.05;
    battery_pct = 60 - 50 * t;
    mode = battery_pct > 20 ? 'ECO' : 'FAILOVER';
    solar_share_pct = 87 - Math.round(12 * t);
  }
  solar_share_pct = solarShare() ?? solar_share_pct; // dalle letture reali del DB locale, se ce ne sono
  return { ts: now.toISOString(), pv_w: Math.round(pv_w), battery_pct: Math.round(battery_pct), load_w, mode, solar_share_pct };
}

// Collector: una lettura subito e poi ogni 30 s; pulizia (>30 giorni) una volta all'ora.
export function startCollector() {
  const tick = () => {
    try {
      const { solar_share_pct, ...reading } = getEnergyState();
      insertReading(reading);
    } catch (e) { console.error('[energy] collector', e); }
  };
  tick();
  setInterval(tick, 30_000).unref();
  setInterval(() => { try { prune(30); } catch (e) { console.error('[energy] prune', e); } }, 3600_000).unref();
}
