import test from 'node:test';
import assert from 'node:assert/strict';
import { interactiveCompany } from '../src/config/demoCompanies.js';
import { demoPositions, openings, isDemoTest } from '../src/config/openings.js';

test('Bartending Base rende idonei a tre colloqui distinti dal quiz', () => {
  const company = { ...interactiveCompany, id: 'voro' };
  const quiz = { company_id: company.id, title: company.title, test_id: 'bar', accepted_boosts: ['bartending'] };
  const rows = demoPositions([company], [quiz]);
  assert.equal(rows.length, 3);
  assert.ok(isDemoTest(company, quiz));
  for (const row of rows) {
    assert.ok(!isDemoTest(company, row));
    assert.deepEqual(row.accepted_boosts, ['bartending']);
    assert.equal(row.company_id, company.id);
  }
  assert.deepEqual(demoPositions([company], [quiz, ...rows]), rows);
  assert.deepEqual(demoPositions([{ ...company, vat: 'other' }], [quiz]), []);
  assert.deepEqual(demoPositions([company], [{ ...quiz, accepted_boosts: [] }]), []);
});

test('Ogni offerta demo ha un ID e un marchio distinti', () => {
  assert.equal(openings.length, 10);
  for (const key of ['id', 'logo', 'brand']) {
    assert.equal(new Set(openings.map(o => o[key])).size, openings.length);
  }
});
