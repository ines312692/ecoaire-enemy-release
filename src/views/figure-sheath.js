import { attachTooltip, chooseOption, h, s, segmented, valuesTable } from '../dom.js';
import { linearFit } from '../logic.js';
import { showOnMap, sourceLinks, verdictTag } from '../shared.js';

const WIDTH = 640;
const HEIGHT = 420;
const MARGIN = { top: 28, right: 24, bottom: 52, left: 56 };
const MAX = 4;

const x = (value) => MARGIN.left + (value / MAX) * (WIDTH - MARGIN.left - MARGIN.right);
const y = (value) => HEIGHT - MARGIN.bottom - (value / MAX) * (HEIGHT - MARGIN.top - MARGIN.bottom);

const RULES = {
  home: {
    label: 'Only parasites known from home',
    text: 'Every fish but one falls on or below the line, and the fitted slope is far from 1. Counted this way, the fishes were released.',
  },
  all: {
    label: 'Every parasite found',
    text: 'Local parasites have filled part of the gap. The interval for the slope now includes 1, so a net release can be neither shown nor ruled out.',
  },
};

/** Labels are placed by hand: seven points, two of them almost on top of each other. */
const LABELS = {
  home: { 'Silurus glanis': [2, -14, 'start'], 'Lepomis gibbosus': [0, 22, 'middle'], 'Pseudorasbora parva': [10, -10, 'start'], 'Leucaspius delineatus': [-10, -10, 'end'], 'Ameiurus melas': [9, -8, 'start'], 'Rhodeus amarus': [-6, -14, 'end'], 'Pimephales promelas': [22, -12, 'middle'] },
  all: { 'Silurus glanis': [10, 18, 'start'], 'Lepomis gibbosus': [0, 22, 'middle'], 'Pseudorasbora parva': [10, 16, 'start'], 'Leucaspius delineatus': [12, 5, 'start'], 'Ameiurus melas': [0, -14, 'middle'], 'Rhodeus amarus': [0, -14, 'middle'], 'Pimephales promelas': [10, 16, 'start'] },
};

const perPopulation = (fish) => fish.nativeSpecies / fish.nativeStudies;

export function renderSheath(root, data, { onShowTest }) {
  const { species, reported, note } = data.figures.sheath;
  const plot = s('svg', { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, class: 'plot', role: 'group', 'aria-label': 'Parasites per population at home and in England and Wales' });
  const ticks = [0, 1, 2, 3, 4];
  plot.append(
    ...ticks.map((tick) => s('line', { x1: x(0), x2: x(MAX), y1: y(tick), y2: y(tick), class: tick ? 'grid' : 'axis' })),
    ...ticks.map((tick) => s('text', { x: x(0) - 10, y: y(tick) + 4, class: 'tick', 'text-anchor': 'end' }, String(tick))),
    ...ticks.map((tick) => s('text', { x: x(tick), y: y(0) + 20, class: 'tick', 'text-anchor': 'middle' }, String(tick))),
    s('text', { x: x(MAX), y: HEIGHT - 8, class: 'axis-title', 'text-anchor': 'end' }, 'Parasite species per population in the native range'),
    s('text', { x: 4, y: 14, class: 'axis-title' }, 'Parasite species per population in England and Wales'),
    s('line', { x1: x(0), y1: y(0), x2: x(MAX), y2: y(MAX), class: 'reference' }),
    s('text', { x: x(3.42), y: y(3.62), class: 'reference-text', 'text-anchor': 'end' }, 'Equal numbers'));

  const fitLine = s('line', { class: 'fit' });
  const points = species.map((fish) => {
    const label = s('text', { class: 'point-label' }, fish.common);
    const dot = s('circle', { r: 6, class: 'point' });
    return { fish, label, dot, node: s('g', { tabindex: 0, role: 'img', class: 'point-group' }, dot, label) };
  });
  plot.append(fitLine, ...points.map((point) => point.node));
  const readout = h('div', { class: 'readout', 'aria-live': 'polite' });
  let current = 'home';

  for (const { fish, node } of points) {
    const describe = () => `${fish.common}: ${perPopulation(fish).toFixed(1)} at home, ${fish[current]} in England and Wales`;
    const show = attachTooltip(node, '');
    show.addEventListener('pointerenter', () => { document.querySelector('.tooltip').textContent = describe(); });
    show.addEventListener('focus', () => { document.querySelector('.tooltip').textContent = describe(); });
  }

  function update(rule) {
    current = rule;
    const inFit = species.filter((fish) => !(rule === 'all' && fish.outlier));
    const { slope, intercept } = linearFit(inFit.map((fish) => [perPopulation(fish), fish[rule]]));
    const [from, to] = [0.4, 3.7];
    fitLine.setAttribute('x1', x(from));
    fitLine.setAttribute('x2', x(to));
    fitLine.setAttribute('y1', y(intercept + slope * from));
    fitLine.setAttribute('y2', y(intercept + slope * to));

    for (const { fish, dot, label, node } of points) {
      const offScale = fish[rule] > MAX;
      const [dx, dy, anchor] = LABELS[rule][fish.latin];
      node.style.transform = `translate(${x(perPopulation(fish))}px, ${y(Math.min(fish[rule], MAX))}px)`;
      node.setAttribute('aria-label', `${fish.common}: ${perPopulation(fish).toFixed(1)} at home, ${fish[rule]} in England and Wales`);
      dot.classList.toggle('point-excluded', offScale);
      label.setAttribute('x', dx);
      label.setAttribute('y', dy);
      label.setAttribute('text-anchor', anchor);
      label.textContent = offScale ? `${fish.common}, ${fish[rule].toFixed(1)}, left out by the authors` : fish.common;
    }

    const result = reported[rule];
    const test = data.testById[result.test];
    readout.replaceChildren(
      verdictTag(test.outcomes[0].verdict),
      h('p', {}, RULES[rule].text),
      h('p', { class: 'stat' }, `Reported slope ${result.slope}, 95% interval ${String(result.ci[0]).replace('-', '−')} to ${result.ci[1]}. A slope of 1 means equal numbers.`),
      sourceLinks(test.src.E, data),
      showOnMap(test.id, onShowTest));
  }

  root.append(
    segmented({ name: 'count-rule', legend: 'Count', value: 'home', options: Object.entries(RULES).map(([id, rule]) => ({ id, label: rule.label })), onChange: update }),
    h('div', { class: 'panel-grid' }, h('div', { class: 'plot-frame' }, plot), readout),
    h('p', { class: 'figure-note' }, note),
    valuesTable('Parasite species recorded per fish species (Tables 1 and 2) and plotted means (Figure 1)',
      ['Fish', 'Species at home', 'Of these, found again', 'All found in England and Wales', 'Per population at home', 'Found again, per population', 'All, per population'],
      species.map((fish) => [h('i', {}, fish.latin), fish.nativeSpecies, fish.sharedSpecies, fish.allSpecies, perPopulation(fish).toFixed(2), fish.home, fish.all])));
  update('home');
  return (rule) => chooseOption(root, 'count-rule', rule);
}
