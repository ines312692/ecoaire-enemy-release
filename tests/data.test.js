/**
 * Checks the extracted data against itself and against numbers printed in the
 * papers, so that a typing error in data/ fails the build.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { lineageVerdict, linearFit } from '../src/logic.js';

const text = (name) => readFile(new URL(`../data/${name}`, import.meta.url), 'utf8');
const read = async (name) => JSON.parse(await text(`${name}.json`));
const [hypothesis, { studies, sources }, evidence, figures] = await Promise.all(['hypothesis', 'studies', 'tests', 'figures'].map(read));

/** Upper tail of the F distribution with (1, df) degrees of freedom, by integrating the t density. */
function pValue(f, df) {
  const t = Math.sqrt(f);
  const steps = 4000;
  const density = (u) => (1 + (u * u) / df) ** (-(df + 1) / 2);
  const integrate = (to) => {
    const width = to / steps;
    let sum = density(0) + density(to);
    for (let i = 1; i < steps; i += 1) sum += density(i * width) * (i % 2 ? 4 : 2);
    return (sum * width) / 3;
  };
  return 1 - integrate(t) / integrate(60);
}

test('every reference between files resolves', () => {
  const studyIds = new Set(studies.map((study) => study.id));
  const claimIds = new Set(hypothesis.claims.map((claim) => claim.id));
  for (const source of Object.values(sources)) assert.ok(studyIds.has(source.study));
  for (const item of evidence.tests) {
    assert.ok(studyIds.has(item.study));
    for (const part of ['H', 'O', 'C', 'E']) {
      assert.ok(item[part] && item.src[part].length, `${item.id} lacks ${part}`);
      for (const id of item.src[part]) assert.equal(sources[id]?.study, item.study, `${item.id}: ${id}`);
    }
    for (const id of Object.keys(evidence.facets)) {
      const value = item.facets[id];
      assert.ok(id === 'claim' ? claimIds.has(value) : evidence.values[value], `${item.id}: ${id}`);
    }
  }
  for (const study of studies) {
    for (const part of Object.values(study.hoce)) for (const id of part.src) assert.equal(sources[id]?.study, study.id, id);
    assert.equal(sources[study.quote.source].study, study.id);
  }
});

test('counts from the Hi Knowledge sheet match the extracted rows', async () => {
  const rows = (await text('hi-knowledge-freshwater.csv')).trim().split('\n').slice(1);
  assert.equal(rows.length, hypothesis.sheet.freshwaterAnnotations);
  assert.equal(rows.filter((row) => row.includes(',Infestation,')).length, hypothesis.sheet.freshwaterInfestation);
  assert.equal(rows.filter((row) => row.includes(',Performance,')).length, hypothesis.sheet.freshwaterPerformance);
  const totals = hypothesis.network.nodes.map((node) => node.supported + node.undecided + node.questioned);
  assert.deepEqual(totals, [163, 140, 50]);
});

test('Sheath et al.: 8.5% of native-range parasites were found again', () => {
  const sum = (key) => figures.sheath.species.reduce((total, fish) => total + fish[key], 0);
  assert.equal(((sum('sharedSpecies') / sum('nativeSpecies')) * 100).toFixed(1), '8.5');
});

test('Sheath et al.: refitting the plotted points gives the printed slopes', () => {
  const { species, reported } = figures.sheath;
  for (const rule of ['home', 'all']) {
    const points = species.filter((fish) => !(rule === 'all' && fish.outlier))
      .map((fish) => [fish.nativeSpecies / fish.nativeStudies, fish[rule]]);
    assert.equal(linearFit(points).slope.toFixed(2), reported[rule].slope.toFixed(2));
  }
});

test('Galipaud et al.: figure letters reproduce the verdict counts', () => {
  const { lineages, invader } = figures.galipaud;
  for (const measure of ['prevalence', 'abundance', 'mortality']) {
    const outcomes = evidence.tests.find((item) => item.id === `galipaud-${measure}`).outcomes;
    for (const { verdict, n, label } of outcomes) {
      const matching = lineages.filter((lineage) => lineageVerdict(measure, lineage, invader) === verdict);
      assert.equal(matching.length, n, `${measure} ${verdict}`);
      for (const lineage of matching) assert.ok(label.includes(lineage.id), `${measure}: ${lineage.id}`);
    }
  }
});

test('Huang et al.: printed P values follow from F with 1 and 96 degrees of freedom', () => {
  const { terms, outcomes, errorDf } = figures.huang;
  assert.equal(terms.length, 15);
  for (const { term, ...values } of terms) {
    for (const { id } of outcomes) {
      const [f, p] = values[id];
      const computed = pValue(f, errorDf);
      // P < 0.001 is stored as 0.001. F is printed with two or three digits, hence the tolerance.
      if (p === 0.001) assert.ok(computed < 0.001, `${term} ${id}`);
      else assert.ok(Math.abs(computed - p) < 0.03, `${term} ${id}: ${computed.toFixed(3)} against ${p}`);
    }
  }
});
