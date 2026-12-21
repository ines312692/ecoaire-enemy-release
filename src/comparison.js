import { h } from './dom.js';
import { compareTests } from './logic.js';
import { pips, resultInWords } from './shared.js';

export const RELATIONS = {
  identical: {
    kind: 'measurement',
    label: 'Same claim, same measure',
    title: 'Same claim, same measure',
    text: 'These two results come from one design and can be read together directly.',
  },
  measurement: {
    kind: 'measurement',
    label: 'Difference in measurement',
    title: 'A difference in measurement',
    text: 'Both tests could prove the same statement wrong. They gauge it differently, so if they disagree, the disagreement is about the evidence and is worth resolving.',
  },
  'shifted-claim': {
    kind: 'meaning',
    label: 'Difference in meaning',
    title: 'A difference in meaning, inside one claim',
    text: 'The claim reads the same, but the word “enemies” covers different things. One result can hold while the other fails, without either being wrong.',
  },
  'different-claim': {
    kind: 'meaning',
    label: 'Difference in meaning',
    title: 'A difference in meaning',
    text: 'The tests address different statements. Both results can be true at once, so a disagreement between them is not a contradiction, and neither can stand in for the other.',
  },
};

/** How two tests differ, with the verdict of the rule on top and the facets below. */
export function comparison(a, b, { facets, values, studyById, claimById }) {
  const { rows, relation } = compareTests(a, b, facets);
  const { kind, title, text } = RELATIONS[relation];
  const nameOf = (facetId, value) => (facetId === 'claim' ? claimById[value].short : values[value]);
  const heading = (test) => h('th', { scope: 'col' }, test.name, h('span', {}, studyById[test.study].label));
  const group = (groupKind, label) => [
    h('tr', { class: 'group' }, h('th', { colspan: 3, scope: 'colgroup' }, label)),
    rows.filter((row) => row.kind === groupKind).map((row) => h('tr', { class: row.same ? 'is-same' : 'is-different' },
      h('th', { scope: 'row' }, row.label),
      row.same
        ? h('td', { colspan: 2 }, `${nameOf(row.id, row.a)} (same)`)
        : [h('td', {}, nameOf(row.id, row.a)), h('td', {}, nameOf(row.id, row.b))])),
  ];

  return h('div', { class: 'comparison' },
    h('div', { class: `relation relation-${kind}` }, h('h3', {}, title), h('p', {}, text)),
    h('table', {},
      h('thead', {}, h('tr', {}, h('td', {}), heading(a), heading(b))),
      h('tbody', {},
        group('meaning', 'What the test means'),
        group('measurement', 'How it is measured'),
        h('tr', { class: 'group' }, h('th', { colspan: 3, scope: 'colgroup' }, 'What it found')),
        h('tr', {}, h('th', { scope: 'row' }, 'Result'),
          [a, b].map((test) => h('td', {}, pips(test), h('span', { class: 'result-words' }, resultInWords(test), test.conditional ? ', in one treatment' : '')))))));
}
