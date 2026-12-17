// Inverter SIMULATO per la demo (D11): stato calcolato al volo, niente collector né energy_readings.
// ponytail: in produzione → collector Modbus + tabella energy_readings (vedi CLAUDE.md).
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
  return { ts: now.toISOString(), pv_w: Math.round(pv_w), battery_pct: Math.round(battery_pct), load_w, mode, solar_share_pct };
}
