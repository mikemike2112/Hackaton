import { allPages, inBatches } from '../src/lib/pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { playableQuestions, scoreAttempt } from '../src/lib/questions.js';
import { PLANS, publicCompany } from '../src/config/plans.js';

test('Standard e Pro preservano gli account dei piani precedenti', () => {
  for (const plan of ['platform', 'platform_pack', 'pro', 'standard']) {
    const company = publicCompany({ plan });
    assert.equal(company.plan, plan === 'standard' ? 'standard' : 'pro');
    assert.equal(PLANS[plan].video, plan !== 'standard');
    assert.equal(PLANS[plan].catalog, plan !== 'standard');
  }
});

test('Il vecchio filmato di esempio non pesa sul punteggio e gli altri media restano', () => {
  const sample = { id: 'pt1', media: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm', points: 10 };
  const real = { id: 'pt2', media: 'catalog/fitness/example.mp4', type: 'video_mc', correct: 0, points: 5 };
  const qs = playableQuestions([sample, real]);
  assert.deepEqual(qs, [real]);
  assert.equal(scoreAttempt(qs, { pt2: { v: 0 } }), 100);
  assert.equal(playableQuestions([{ ...sample, id: 'custom' }, real]).length, 2);
});

test('Catalogo oltre 50 posizioni e richieste IN oltre una pagina', async () => {
  const input = Array.from({ length: 240 }, (_, n) => n);
  const rows = await allPages(() => ({ range: (a, b) => ({ data: input.slice(a, b + 1) }) }));
  assert.deepEqual(rows, input);
  assert.deepEqual(await inBatches(rows, batch => {
    assert.ok(batch.length <= 60);
    return batch;
  }), input);
  await assert.rejects(allPages(() => ({ range: () => ({ error: Error('offline') }) })), /offline/);
});
