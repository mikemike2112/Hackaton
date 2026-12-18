import { Router } from 'express';
import { PLANS, publicCompany } from '../config/plans.js';
import { screenAteco } from '../config/ateco.js';
import { supabase } from '../lib/supabase.js';
import { requireAuth } from '../middleware/auth.js';
import { requireActiveCompany } from '../middleware/company.js';

// Validazione a mano; ritorna il motivo dell'errore o null.
// ponytail: P.IVA solo 11 cifre, niente cifra di controllo → algoritmo Luhn-like
function validate({ name, vat, ateco, plan } = {}) {
  if (typeof name !== 'string' || !name.trim()) return 'Nome azienda obbligatorio';
  if (typeof vat !== 'string' || !/^\d{11}$/.test(vat.trim())) return 'P.IVA non valida (11 cifre)';
  if (typeof ateco !== 'string' || !/^\d{2}(\.\d{1,2}){0,2}$/.test(ateco.trim())) return 'Codice ATECO non valido';
  if (typeof plan !== 'string' || !Object.hasOwn(PLANS, plan)) return 'Piano non valido';
  return null;
}

const r = Router();

r.post('/companies', requireAuth, async (req, res) => {
  const invalid = validate(req.body);
  if (invalid) return res.status(400).json({ error: invalid });
  const { name, vat, ateco, plan } = req.body;
  const { status, reason } = screenAteco(ateco);
  // Le rifiutate vengono salvate lo stesso (traccia ESG, impedisce nuovi tentativi)
  const { data, error } = await supabase().from('companies').insert({
    id: req.user.id,
    name: name.trim(),
    vat: vat.trim(),
    ateco: ateco.trim(),
    plan: plan === 'standard' ? plan : 'platform_pack',
    status,
    reject_reason: status === 'rejected' ? reason : null,
  }).select().single();
  if (error) {
    if (error.code === '23505') {
      const where = `${error.message} ${error.details ?? ''}`;
      return res.status(409).json({
        error: where.includes('vat') ? 'P.IVA già registrata' : "Hai già registrato un'azienda",
      });
    }
    console.error('[companies] insert', error);
    return res.status(500).json({ error: 'Errore database' });
  }
  if (status === 'rejected') {
    return res.status(403).json({ error: `Iscrizione rifiutata: ${reason}`, reject_reason: reason, company: publicCompany(data) });
  }
  res.status(201).json(publicCompany(data));
});

r.get('/companies/me', requireAuth, async (req, res) => {
  const { data, error } = await supabase().from('companies').select('*').eq('id', req.user.id).maybeSingle();
  if (error) {
    console.error('[companies] me', error);
    return res.status(500).json({ error: 'Errore database' });
  }
  if (!data) return res.status(404).json({ error: 'Azienda non registrata' });
  res.json(publicCompany(data));
});

// Passaggio al piano Pro (sblocca il catalogo). Solo aziende approvate.
// ponytail: pagamento simulato, nessun downgrade → integrazione pagamenti + PATCH del piano
r.post('/companies/me/upgrade', requireAuth, requireActiveCompany, async (req, res) => {
  if (PLANS[req.company.plan].catalog) return res.status(409).json({ error: 'Hai già il piano Pro' });
  const { data, error } = await supabase().from('companies').update({ plan: 'platform_pack' })
    .eq('id', req.company.id).select().single();
  if (error) {
    console.error('[companies] upgrade', error);
    return res.status(500).json({ error: 'Errore database' });
  }
  res.json(publicCompany(data));
});

export default r;
