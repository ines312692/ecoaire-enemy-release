import { comparison } from '../comparison.js';
import { h, withNames } from '../dom.js';
import { overallVerdict } from '../logic.js';
import { sourceLinks, studyIcon, verdictIcon, verdictLabel, verdictTag } from '../shared.js';

const PARTS = [
  ['H', 'Hypothesis'],
  ['O', 'Operationalization'],
  ['C', 'Context'],
  ['E', 'Evidence'],
];

const iconButton = (label, symbol, onclick) => h('button', { type: 'button', class: 'icon-button', 'aria-label': label, title: label, onclick }, symbol);

/** Panel content for one test, read through the four-part framework. */
export function testPanel(test, data, { onClose, onStep, onCompare, onShowData }) {
  const study = data.studyById[test.study];
  const claim = data.claimById[test.facets.claim];
  const { formal } = claim;
  return [
    h('div', { class: 'panel-bar' },
      h('p', {}, studyIcon(study.id), study.label),
      iconButton('Previous test', '‹', () => onStep(-1)),
      iconButton('Next test', '›', () => onStep(1)),
      iconButton('Close', '×', onClose)),
    h('div', { class: 'panel-body' },
      h('h2', {}, test.name),
      h('p', { class: 'panel-claim' }, h('span', { class: 'step' }, claim.step), claim.long),
      verdictTag(overallVerdict(test), test.conditional ? 'Supports, in one treatment' : undefined),
      test.outcomes.length > 1 && h('ul', { class: 'outcomes' }, test.outcomes.map((outcome) =>
        h('li', {}, verdictIcon(outcome.verdict), h('span', {}, h('strong', {}, `${verdictLabel(outcome.verdict)} (${outcome.n})`), ' ', withNames(outcome.label))))),
      h('div', { class: 'panel-actions' },
        test.figure && h('button', { type: 'button', class: 'button button-primary', onclick: () => onShowData(test) }, 'See the data'),
        h('button', { type: 'button', class: 'button', onclick: () => onCompare(test.id) }, 'Compare with another test')),
      PARTS.map(([letter, name]) => h('section', { class: 'part' },
        h('h3', {}, h('span', { class: 'letter' }, letter), name),
        h('p', {}, withNames(test[letter])),
        sourceLinks(test.src[letter], data))),
      h('section', { class: 'part' }, h('h3', {}, 'Read with care'), h('p', {}, withNames(test.caveat))),
      h('details', { class: 'formal' },
        h('summary', {}, 'Formal statement of this claim'),
        h('p', {}, formal.subject, ' ', h('strong', {}, formal.relation), ' ', formal.object, '. ',
          h('a', { href: `https://www.wikidata.org/wiki/${formal.qid}` }, `Wikidata ${formal.qid}`)),
        formal.note && h('p', {}, formal.note))),
  ];
}

/** Panel content for two tests selected on the map. */
export function pairPanel(a, b, data, { onClose, onRestart }) {
  return [
    h('div', { class: 'panel-bar' }, h('p', {}, 'Two tests compared'), iconButton('Close', '×', onClose)),
    h('div', { class: 'panel-body' },
      comparison(a, b, data),
      h('div', { class: 'panel-actions' },
        h('button', { type: 'button', class: 'button button-primary', onclick: onRestart }, 'Compare another pair'),
        h('a', { class: 'button', href: '#meaning' }, 'Read about the rule'))),
  ];
}
