// DB energia LOCALE (SQLite, node:sqlite) separato da Supabase: letture dell'inverter ogni 30 s.
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const file = resolve(process.cwd(), process.env.ENERGY_DB_PATH ?? './data/energy.db');
mkdirSync(dirname(file), { recursive: true });
const db = new DatabaseSync(file);
db.exec(`
  create table if not exists energy_readings (
    ts          text primary key,
    pv_w        real not null,
    battery_pct real not null,
    load_w      real not null,
    mode        text not null check (mode in ('SOLAR','ECO','FAILOVER'))
  );
  create index if not exists energy_readings_ts_idx on energy_readings (ts);
`);

const since = (ms) => new Date(Date.now() - ms).toISOString();
const ins = db.prepare('insert or replace into energy_readings (ts, pv_w, battery_pct, load_w, mode) values (?, ?, ?, ?, ?)');

export const insertReading = (r) => { ins.run(r.ts, r.pv_w, r.battery_pct, r.load_w, r.mode); };

// ultime `hours` ore (max 72), dalla più vecchia
export const history = (hours = 24) => {
  const h = Math.min(72, Math.max(1, Number(hours) || 24));
  return db.prepare('select ts, pv_w, battery_pct, load_w, mode from energy_readings where ts >= ? order by ts asc')
    .all(since(h * 3600_000)).map((x) => ({ ...x }));
};

export const latest = () => {
  const x = db.prepare('select ts, pv_w, battery_pct, load_w, mode from energy_readings order by ts desc limit 1').get();
  return x ? { ...x } : null;
};

// % di letture SOLAR nelle ultime `hours` ore; null se nessuna lettura
export const solarShare = (hours = 24) => {
  const x = db.prepare("select count(*) n, sum(mode = 'SOLAR') s from energy_readings where ts >= ?").get(since(hours * 3600_000));
  return x.n ? Math.round((100 * x.s) / x.n) : null;
};

export const prune = (days = 30) => { db.prepare('delete from energy_readings where ts < ?').run(since(days * 86400_000)); };
