import { comparison } from '../comparison.js';
import { h } from '../dom.js';

export function renderMeaning(root, data, { onPickOnMap }) {
  const { pairs, testById } = data;
  const result = h('div', { 'aria-live': 'polite' });
  const examples = pairs.map((pair) => h('button', { type: 'button', class: 'button', 'aria-pressed': 'false', onclick: () => choose(pair) }, pair.label));

  function choose(pair) {
    examples.forEach((button, index) => button.setAttribute('aria-pressed', String(pairs[index] === pair)));
    result.replaceChildren(comparison(testById[pair.a], testById[pair.b], data));
  }

  root.append(
    h('div', { class: 'presets' }, h('span', {}, 'Examples'), examples),
    result,
    h('div', { class: 'panel-actions' },
      h('button', { type: 'button', class: 'button button-primary', onclick: onPickOnMap }, 'Pick your own pair on the map')));
  choose(pairs[0]);
}
