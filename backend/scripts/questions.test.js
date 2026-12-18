import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTest, disallowedTypes } from '../src/lib/validateTest.js';
import { stripSolutions, scoreAttempt } from '../src/lib/questions.js';

const imgMc = { id: 'a', type: 'image_mc', prompt: 'Riga?', points: 10, media: 'x/a.png', options: ['1', '2'], correct: 1 };
const imgTf = { id: 'b', type: 'image_tf', prompt: 'Corretto?', points: 5, media: 'x/b.png', correct: false };
const body = (questions) => ({ title: 'T', duration_sec: 60, questions });

test('image_mc e image_tf validi', () => {
  assert.equal(validateTest(body([imgMc, imgTf])), null);
});

test('domande immagine: immagine, opzioni e risposta obbligatorie', () => {
  assert.match(validateTest(body([{ ...imgMc, media: undefined }])), /immagine mancante/);
  assert.match(validateTest(body([{ ...imgTf, media: '' }])), /immagine mancante/);
  assert.match(validateTest(body([{ ...imgMc, correct: 2 }])), /risposta corretta/);
  assert.match(validateTest(body([{ ...imgMc, options: ['solo'] }])), /opzioni/);
  assert.match(validateTest(body([{ ...imgTf, correct: 0 }])), /risposta corretta/);
  assert.match(validateTest(body([{ ...imgTf, prompt: '' }])), /testo mancante/);
});

test('immagini in tutti i piani, video solo Platform', () => {
  const video = { id: 'v', type: 'video_mc', prompt: 'p', points: 1, media: 'x/v.mp4', options: ['a', 'b'], correct: 0 };
  assert.deepEqual(disallowedTypes([imgMc, imgTf], 'standard'), []);
  assert.deepEqual(disallowedTypes([imgMc, video], 'standard'), ['video_mc']);
  assert.deepEqual(disallowedTypes([imgMc, imgTf, video], 'platform'), []);
});

test('al candidato non arrivano le soluzioni, il punteggio le usa', () => {
  assert.ok(!JSON.stringify(stripSolutions([imgMc, imgTf])).includes('correct'));
  assert.equal(scoreAttempt([imgMc, imgTf], { a: { v: 1 }, b: { v: false } }), 100);
  assert.equal(scoreAttempt([imgMc, imgTf], { a: { v: 1 }, b: { v: true } }), 67);
  assert.equal(scoreAttempt([imgMc, imgTf], { a: { v: '1' } }), 0); // tipo sbagliato non vale
});
