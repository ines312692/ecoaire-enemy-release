import { h } from '../dom.js';
import { studyIcon } from '../shared.js';
import { renderGalipaud } from './figure-galipaud.js';
import { renderHuang } from './figure-huang.js';
import { renderSheath } from './figure-sheath.js';

const FIGURES = [
  {
    study: 'sheath', render: renderSheath, title: 'Which parasites count?',
    intro: 'Introduced fishes are compared with the same species at home. Change what is counted and the points move towards the line of equal numbers.',
  },
  {
    study: 'galipaud', render: renderGalipaud, title: 'Which native is the yardstick?',
    intro: 'One “native species” turns out to be seven genetic lineages. Pick the lineage you would have compared the invader with.',
  },
  {
    study: 'huang', render: renderHuang, title: 'How much do herbivores matter?',
    intro: 'Four factors vary at once. The bars show how much of the remaining variation each factor or combination explains.',
  },
];

export function renderFigures(root, data, { onShowTest }) {
  const items = FIGURES.map((figure) => {
    const { label } = data.studyById[figure.study];
    const panel = h('article', { class: 'figure-panel', id: `figure-${figure.study}`, role: 'tabpanel', 'aria-labelledby': `tab-${figure.study}` },
      h('p', { class: 'figure-intro' }, figure.intro));
    const show = figure.render(panel, data, { onShowTest });
    const tab = h('button', {
      type: 'button', role: 'tab', id: `tab-${figure.study}`, 'aria-controls': panel.id,
      onclick: () => select(figure.study), onkeydown: moveWithArrows,
    }, studyIcon(figure.study), h('span', {}, h('strong', {}, figure.title), h('span', {}, label)));
    return { id: figure.study, tab, panel, show };
  });

  function select(id) {
    for (const item of items) {
      const active = item.id === id;
      item.tab.setAttribute('aria-selected', String(active));
      item.tab.tabIndex = active ? 0 : -1;
      item.panel.hidden = !active;
    }
  }

  function moveWithArrows(event) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const index = items.findIndex((item) => item.tab === event.currentTarget);
    const next = items[(index + step + items.length) % items.length];
    select(next.id);
    next.tab.focus();
  }

  root.append(
    h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Studies' }, items.map((item) => item.tab)),
    ...items.map((item) => item.panel));
  select('sheath');

  return {
    /** Open the figure behind a test, with the control set to that test. */
    open(test) {
      select(test.study);
      items.find((item) => item.id === test.study).show(test.figure);
    },
  };
}
