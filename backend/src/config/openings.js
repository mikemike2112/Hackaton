import { companies, interactiveCompany } from './demoCompanies.js';

// Sedi fittizie delle aziende demo. Gli ID sono stabili anche prima della prima richiesta.
const vacancies = [
  [1, interactiveCompany, 'Caffè Riva', 'Barista di caffetteria', 'Ancona', 'riva'],
  [2, interactiveCompany, 'Hotel Mirto', 'Addetto alle colazioni', 'Jesi', 'mirto'],
  [3, interactiveCompany, 'Luna Club', 'Barman serale', 'Senigallia', 'luna'],
  [4, companies[0], 'Pasta Levante', 'Pastaio junior', 'Ancona', 'pasta'],
  [5, companies[2], 'Quadro Ambra', 'Addetto al cablaggio', 'Osimo', 'ambra'],
  [6, companies[4], 'Cura Iris', 'Infermiere di reparto', 'Pesaro', 'iris'],
  [7, companies[6], 'Pixel Porto', 'Frontend developer', 'Ancona', 'pixel'],
  [8, companies[6], 'Porto Labs', 'Tester software', 'Jesi', 'labs', 'Sviluppatore web junior – debug'],
  [9, companies[8], 'Ritmo Corallo', 'Trainer di sala', 'Senigallia', 'ritmo'],
  [10, companies[10], 'Sole Zaffiro', 'Tecnico fotovoltaico', 'Jesi', 'sole'],
];

export const openings = vacancies.map(([n, company, brand, title, city, logo, source = company.title]) => ({
  id: 'bca5240a-1767-41db-a47a-' + String(n).padStart(12, '0'),
  company, brand, title, city, logo, source,
}));

export function demoPositions(companies, positions) {
  const rows = [];
  for (const offer of openings) {
    const company = companies.find(c => c.vat === offer.company.vat && c.name === offer.company.name);
    if (!company) continue;
    const source = positions.find(p => p.company_id === company.id && p.title === offer.source);
    if (!source?.accepted_boosts?.length) continue;
    rows.push({
      id: offer.id, company_id: company.id, test_id: source.test_id,
      title: offer.title, city: offer.city, requirements: offer.brand,
      accepted_boosts: source.accepted_boosts,
    });
  }
  return rows;
}

export function isDemoTest(company, position) {
  return !!company && openings.some(o => o.company.vat === company.vat &&
    o.company.name === company.name && o.source === position.title);
}
