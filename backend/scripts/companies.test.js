import test from 'node:test';
import assert from 'node:assert/strict';
import { companies, interactiveCompany, withDemoJobs } from '../src/config/demoCompanies.js';

test('Due aziende per categoria e una foto distinta per scheda', () => {
  const active = companies.map(c => ({...c, positions:[{ count:0 }]}));
  const jobs = withDemoJobs([], active);
  assert.equal(new Set(jobs.map(j => j.photo)).size, 12);
  for (const sector of ['Ristorazione','Elettricità','Sanità','Informatica','Fitness','Energia']) {
    assert.equal(jobs.filter(j => j.sector === sector && j.preview).length, 2);
  }
  assert.ok(jobs.every(j => !j.id.includes('-0000') && !j.matching_codes.length));
});

test('Il quiz sostituisce la scheda di prova e mantiene i Boost', () => {
  const c = companies[8];
  const job = {company_name:c.name, title:c.title, matching_codes:['CLD']};
  const jobs = withDemoJobs([job], [{...c, positions:[{count:1}]}]);
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].photo, 8);
  assert.ok(!jobs[0].preview);
  assert.deepEqual(jobs[0].matching_codes, ['CLD']);
});

test('Le foto degli annunci precedenti dipendono dal ruolo, anche cambiando ordine', () => {
  const jobs = ['Istruttore fitness – Ancona', 'PT sede Jesi', 'Istruttore sala pesi', 'Tecnico impianto fotovoltaico'].map(title => ({title}));
  assert.deepEqual(withDemoJobs(jobs, []).map(j => j.photo), [15, 12, 16, 13]);
  assert.deepEqual(withDemoJobs([{title:'Istruttore fitness', photo:9}], [])[0].photo, 9);
});

test('Sei Boost di prova distinti, senza certificati fittizi o foto duplicate', () => {
  const active = companies.map(c => ({ ...c, positions: [{ count: 0 }] }));
  const jobs = withDemoJobs([
    { title: 'Falco Gym Club', sector: 'Fitness' },
    { title: 'Sviluppatore web junior – debug', company_name: companies[6].name },
    { title: interactiveCompany.title, company_name: interactiveCompany.name },
  ], active);
  const previews = jobs.filter(j => j.boost_preview);
  assert.equal(previews.length, 6);
  assert.equal(new Set(previews.map(j => j.boost_preview)).size, 6);
  assert.ok(previews.every(j => j.preview && !j.accepted_boosts.length));
  assert.equal(jobs[0].photo, -1);
  assert.equal(new Set(jobs.map(j => j.codeCover ? 'code' : j.photo)).size, jobs.length);
});
