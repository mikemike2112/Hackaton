import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import boosts from '../src/routes/boosts.js';
import { interactiveCompany } from '../src/config/demoCompanies.js';

// L'API usa il client Supabase reale con trasporto in memoria. Nessuna scrittura remota.
test('Profilo candidato, idoneità, richiesta, persistenza e divieto di candidatura al quiz', async t => {
  process.env.SUPABASE_URL = 'https://test.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  const user = { id: 'candidate', email: 'demo@example.invalid' };
  const company = { ...interactiveCompany, id: 'company', status: 'active' };
  const exam = { id: 'bar', title: 'Bartending Base', pass_score: 60, sector: 'Ristorazione' };
  const quiz = { id: '1a4f2869-045f-4165-b756-858b19144fb4', title: company.title, company_id: company.id,
    test_id: exam.id, accepted_boosts: [exam.id], companies: company, tests: exam };
  const code = 'CLD-2026-ABC123';
  const positions = [quiz];
  const requests = [];
  const original = globalThis.fetch;
  const api = express().use(express.json(), boosts).listen(0, '127.0.0.1');
  t.after(() => api.close());
  await new Promise(resolve => api.once('listening', resolve));
  const call = (path, body) => original('http://127.0.0.1:' + api.address().port + path, {
    method: body ? 'POST' : 'GET', body: JSON.stringify(body),
    headers: { authorization: 'Bearer fixture', 'content-type': 'application/json' },
  });
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    const url = new URL(input);
    assert.equal(url.host, 'test.invalid');
    const key = url.pathname.split('/').at(-1);
    const json = data => Response.json(data);
    if (key === 'user') return json(user);
    if (key === 'attempts') {
      assert.equal(url.searchParams.get('candidate_id'), 'eq.' + user.id);
      return json([{ cert_code: code, candidate_name: 'Demo', score: 90, positions: quiz }]);
    }
    if (key === 'companies') return json(url.searchParams.has('id') ? company : [company]);
    if (key === 'tests') return json([exam]);
    if (key === 'positions') {
      if (init.method === 'POST') {
        positions.push({ ...JSON.parse(init.body), companies: company, tests: exam });
        return new Response(null, { status: 201 });
      }
      const id = url.searchParams.get('id')?.slice(3);
      if (!id) return json(positions);
      const rows = positions.filter(p => p.id === id);
      return json(new Headers(init.headers).get('accept')?.includes('object') ? rows[0] : rows);
    }
    if (key === 'interview_requests') {
      if (init.method !== 'POST') return json(requests);
      const row = { ...JSON.parse(init.body), id: 'request', status: 'pending' };
      requests.push(row);
      return json(row);
    }
    throw Error(key);
  });
  const result = await call('/boosts');
  assert.equal(result.status, 200);
  assert.equal((await result.json())[0].company_name, company.name);
  const jobs = await (await call('/jobs')).json();
  const matches = jobs.filter(j => j.opening && j.matching_codes.includes(code));
  assert.equal(matches.length, 3);
  const send = id => call('/interview-requests', { position_id: id, cert_code: code });
  assert.equal((await send(quiz.id)).status, 403);
  const response = await send(matches[0].id);
  assert.equal(response.status, 201);
  assert.equal((await response.json()).status, 'pending');
  assert.equal(requests.length, 1);
  const after = await (await call('/jobs')).json();
  assert.equal(after.filter(j => j.opening).length, 3);
  assert.equal(after.find(j => j.id === matches[0].id).request_status, 'pending');
});
