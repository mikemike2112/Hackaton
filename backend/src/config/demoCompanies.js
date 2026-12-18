const rows = [
  ['Pasta Levante','56.10','Ristorazione','Cuoco','Ancona','Pasta fresca'],
  ['Lievito Blu','56.10','Ristorazione','Pizzaiolo','Jesi','Forno a legna'],
  ['Quadro Ambra','43.21','Elettricità','Cablatore','Osimo','Schemi elettrici'],
  ['Luce Arco','43.21','Elettricità','Elettricista','Fano','Impianti civili'],
  ['Cura Iris','86.90','Sanità','Infermiere','Pesaro','Laurea in infermieristica'],
  ['Passo Lilla','86.90','Sanità','Fisioterapista','Macerata','Riabilitazione'],
  ['Pixel Porto','62.01','Informatica','Sviluppatore web','Ancona','React e CSS'],
  ['Nodo Cedro','62.03','Informatica','Sistemista','Urbino','Reti e Linux'],
  ['Ritmo Corallo','93.13','Fitness','Personal trainer','Senigallia','Tecnica dei pesi'],
  ['Forza Marea','93.13','Fitness','Istruttore fitness','Fermo','Sala pesi'],
  ['Sole Zaffiro','43.21','Energia','Installatore fotovoltaico','Jesi','Cablaggio FV'],
  ['Vento Lime','33.12','Energia','Tecnico eolico','Fabriano','Manutenzione turbine'],
];

export const demoBoosts = {
  Pizzaiolo: 'Impasti e lievitazione',
  Elettricista: 'Lettura dei consumi',
  Fisioterapista: 'Pianificazione delle sedute',
  Sistemista: 'Reti e servizi Linux',
  'Istruttore fitness': 'Circuiti di allenamento',
  'Tecnico eolico': 'Monitoraggio delle turbine',
};

export const companies = rows.map(([brand, ateco, sector, title, city, requirements], photo) => ({
  name: 'Demo ' + brand, vat: String(99000000001 + photo), ateco,
  sector, title, city, requirements, photo,
  catalog: photo === 8 ? 'Fitness' : photo === 10 ? 'Energie rinnovabili' : null,
}));

// Azienda del quiz interattivo (scene): card senza foto e in cima alla lista (seed-interactive.js)
export const interactiveCompany = {
  name: 'Demo Voro House', vat: '99000000013', ateco: '56.30', title: 'Barista – quiz interattivo', city: 'Jesi',
  requirements: 'Caffetteria e cappuccino',
};

export function withDemoJobs(jobs, active) {
  for (const { name, vat, photo, title, city, sector, requirements } of companies) {
    const company = active.find(c => c.vat === vat && c.name === name);
    if (!company) continue;
    const job = jobs.find(j => j.company_name === name && j.title === title);
    if (job) Object.assign(job, { photo, sector });
    else if (company.positions[0]?.count === 0) jobs.push({
      id: 'preview-' + photo, company_name: name, photo, title, city, sector, requirements,
      preview: true, boost_preview: demoBoosts[title], accepted_boosts: [], matching_codes: [], request_status: null,
    });
  }
  for (const job of jobs) {
    if (job.photo != null) continue;
    // altri annunci di un'azienda demo: stessa foto dell'azienda
    const demo = companies.find(c => c.name === job.company_name);
    if (demo) {
      if (job.title === 'Sviluppatore web junior – debug') job.codeCover = true;
      else job.photo = demo.photo;
      continue;
    }
    const role = job.title.toLowerCase();
    const roles = [/^pt /, /fotovolta|pannelli solari/, /animator/, /istruttore fitness/, /sala pesi|palestra/, /personal trainer/];
    const index = roles.findIndex(pattern => pattern.test(role));
    if (index >= 0) job.photo = 12 + index;
    else if (/fitness/i.test(job.sector ?? '')) job.photo = 12;
    else if (/energi/i.test(job.sector ?? '')) job.photo = 10;
  }
  for (const job of jobs) if (job.company_name === interactiveCompany.name) job.photo = -1;
  // ponytail: sort stabile, la card interattiva va prima
  return jobs.sort((a, b) => (b.photo === -1) - (a.photo === -1));
}
