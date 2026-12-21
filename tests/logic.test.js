import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import {
  compareTests, countVerdicts, lineageVerdict, linearFit, overallVerdict, partialEtaSquared, sourceUrl,
} from '../src/logic.js';

const read = async (name) => JSON.parse(await readFile(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
const { tests, facets } = await read('tests');
const byId = Object.fromEntries(tests.map((item) => [item.id, item]));
const relation = (a, b) => compareTests(byId[a], byId[b], facets).relation;

test('source links point to figures, anchors or exact passages', () => {
  const study = { page: 'https://example.org/paper' };
  assert.equal(sourceUrl({ path: '/figures/1' }, study), 'https://example.org/paper/figures/1');
  assert.equal(sourceUrl({ anchor: 'fig2' }, study), 'https://example.org/paper#fig2');
  assert.equal(sourceUrl({ find: 'four-way, tested' }, study), 'https://example.org/paper#:~:text=four%2Dway%2C%20tested');
});

test('a change of gauge is a difference in measurement', () => {
  assert.equal(relation('galipaud-prevalence', 'galipaud-abundance'), 'measurement');
  assert.equal(relation('sheath-natives', 'galipaud-prevalence'), 'measurement');
});

test('a change of enemies, baseline or claim is a difference in meaning', () => {
  assert.equal(relation('sheath-home', 'sheath-all'), 'shifted-claim');
  assert.equal(relation('sheath-all', 'sheath-natives'), 'different-claim');
  assert.equal(relation('galipaud-prevalence', 'galipaud-mortality'), 'different-claim');
});

test('two terms of one model are the same claim and measure', () => {
  assert.equal(relation('huang-main', 'huang-interaction'), 'identical');
});

test('comparison does not depend on the order of the tests', () => {
  for (const a of tests) for (const b of tests) assert.equal(relation(a.id, b.id), relation(b.id, a.id));
});

test('verdicts are counted per comparison', () => {
  assert.deepEqual(countVerdicts(byId['galipaud-prevalence']), { supports: 4, neutral: 1, contradicts: 2 });
  assert.equal(overallVerdict(byId['galipaud-prevalence']), 'mixed');
  assert.equal(overallVerdict(byId['sheath-home']), 'supports');
});

test('a shared letter means no significant difference', () => {
  const invader = { prevalence: { value: 10, letters: 'c' } };
  const native = (value, letters) => ({ prevalence: { value, letters } });
  assert.equal(lineageVerdict('prevalence', native(12, 'cd'), invader), 'neutral');
  assert.equal(lineageVerdict('prevalence', native(20, 'b'), invader), 'supports');
  assert.equal(lineageVerdict('prevalence', native(2, 'e'), invader), 'contradicts');
});

test('statistics helpers', () => {
  assert.deepEqual(linearFit([[0, 1], [1, 3], [2, 5]]), { slope: 2, intercept: 1 });
  assert.equal(partialEtaSquared(4, 96), 0.04);
});
