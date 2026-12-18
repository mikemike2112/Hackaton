// Inverter SIMULATO per la demo (D11): stato calcolato al volo; il collector lo scrive ogni 30 s
// nel DB energia locale (SQLite, lib/energyStore.js), separato da Supabase.
// ponytail: inverter simulato → in produzione lettura Modbus/SunSpec al posto di getEnergyState().
import { history, insertReading, prune, solarShare } from './energyStore.js';

let cloudSince = null; // ms epoch da quando è attiva la "nuvola"; null = sole

export const setCloud = (on) => { cloudSince = on ? (cloudSince ?? Date.now()) : null; };

// Produzione FV simulata: curva solare 6-20 con minimo 900 W (la demo resta SOLAR anche di sera)
// e passaggi di nuvole. Deterministica nel tempo: lo storico ricostruito non cambia a ogni lettura.
export function pvAt(ms) {
  const d = new Date(ms);
  const h = d.getHours() + d.getMinutes() / 60;
  const sun = Math.max(900, 3000 * Math.max(0, Math.sin((Math.PI * (h - 6)) / 14)));
  const m = ms / 60_000;
  const clouds = 0.8 + 0.1 * Math.sin(m / 37) + 0.07 * Math.sin(m / 11 + 1) + 0.03 * Math.sin(m / 3.7 + 2); // 0,6-1
  return Math.round(sun * clouds);
}
const loadAt = (ms) => Math.round(400 + 40 * Math.sin(ms / 60_000 / 23) + 20 * Math.sin(ms / 60_000 / 5 + 3));

// Storico per il grafico: letture reali del DB locale; le ore prima della prima lettura
// (container appena avviato) sono simulate con la stessa curva, un punto ogni 10 minuti.
// ponytail: riempimento simulato solo per la demo → togliere con l'inverter vero.
export function historyFilled(hours = 24) {
  const h = Math.min(72, Math.max(1, Number(hours) || 24));
  const real = history(h);
  const end = real.length ? Date.parse(real[0].ts) : Date.now();
  const fake = [];
  for (let t = Date.now() - h * 3600_000; t < end - 60_000; t += 600_000) {
    fake.push({ ts: new Date(t).toISOString(), pv_w: pvAt(t), battery_pct: 85, load_w: loadAt(t), mode: 'SOLAR' });
  }
  return [...fake, ...real];
}

export function getEnergyState(now = new Date()) {
  const sun = pvAt(now.getTime());
  const load_w = loadAt(now.getTime());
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
      const { solar_share_pct: _share, ...reading } = getEnergyState();
      insertReading(reading);
    } catch (e) { console.error('[energy] collector', e); }
  };
  tick();
  setInterval(tick, 30_000).unref();
  setInterval(() => { try { prune(30); } catch (e) { console.error('[energy] prune', e); } }, 3600_000).unref();
}
