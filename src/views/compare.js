import { h, withNames } from '../dom.js';
import { sourceLinks, studyIcon } from '../shared.js';

const PARTS = [
  ['H', 'Hypothesis', 'What does the study claim?'],
  ['O', 'Operationalization', 'How is it tested?'],
  ['C', 'Context', 'Which conditions matter?'],
  ['E', 'Evidence', 'What does the evidence say?'],
];

export function renderCompare(root, data) {
  const rows = PARTS.map(([letter, name, question]) => {
    const more = data.studies.map((study) => h('div', { class: 'more', hidden: true },
      h('p', {}, withNames(study.hoce[letter].text)),
      letter === 'E' && h('p', {}, h('strong', {}, 'Authors’ own reading. '), study.authorView),
      sourceLinks(study.hoce[letter].src, data)));
    const toggle = h('button', { type: 'button', class: 'row-toggle', 'aria-expanded': 'false', onclick: () => open(toggle.getAttribute('aria-expanded') === 'false') },
      h('span', { class: 'letter' }, letter), h('span', {}, name, h('span', { class: 'question' }, question)));

    function open(isOpen) {
      toggle.setAttribute('aria-expanded', String(isOpen));
      for (const node of more) node.hidden = !isOpen;
    }

    const node = h('tr', {}, h('th', { scope: 'row' }, toggle),
      data.studies.map((study, index) => h('td', { 'data-study': study.label },
        h('p', { class: 'key' }, study.hoce[letter].key), more[index])));
    return { node, open };
  });

  const all = h('button', { type: 'button', class: 'button', 'aria-pressed': 'false', onclick: () => {
    const isOpen = all.getAttribute('aria-pressed') === 'false';
    all.setAttribute('aria-pressed', String(isOpen));
    all.textContent = isOpen ? 'Close all rows' : 'Open all rows';
    for (const row of rows) row.open(isOpen);
  } }, 'Open all rows');

  root.append(
    h('div', { class: 'matrix-tools' }, all),
    h('table', { class: 'matrix' },
      h('caption', { class: 'visually-hidden' }, 'Hypothesis, operationalization, context and evidence in the three studies'),
      h('thead', {}, h('tr', {}, h('td', {}), data.studies.map((study) =>
        h('th', { scope: 'col' }, studyIcon(study.id), h('span', { class: 'study-name' }, study.label),
          h('span', { class: 'study-system' }, `${study.system}, ${study.place}`))))),
      h('tbody', {}, rows.map((row) => row.node))));
}
