import { attachTooltip, chooseOption, h, s, segmented, valuesTable } from '../dom.js';
import { lineageVerdict } from '../logic.js';
import { showOnMap, sourceLinks, verdictLabel, verdictShape, verdictTag } from '../shared.js';

const WIDTH = 640;
const ROW = 38;
const MARGIN = { top: 34, right: 20, bottom: 46, left: 92 };

const MEASURES = {
  prevalence: { label: 'Share infected', axis: 'Hosts infected, % (95% interval)', domain: [0, 40], ticks: [0, 10, 20, 30, 40], digits: 1, test: 'galipaud-prevalence' },
  abundance: { label: 'Parasites per host', axis: 'Parasites per host (95% interval)', domain: [0, 0.8], ticks: [0, 0.2, 0.4, 0.6, 0.8], digits: 2, test: 'galipaud-abundance' },
  mortality: { label: 'Deaths caused by parasites', axis: 'Change in parasite load with body size, β1 (± 1 standard error)', domain: [-1, 1.5], ticks: [-1, -0.5, 0, 0.5, 1, 1.5], digits: 2, test: 'galipaud-mortality' },
};

const REASON = {
  prevalence: { supports: 'is infected more often than the invader', neutral: 'is infected about as often as the invader', contradicts: 'is infected less often than the invader' },
  abundance: { supports: 'carries more parasites than the invader', neutral: 'carries about as many parasites as the invader', contradicts: 'carries fewer parasites than the invader' },
  mortality: { supports: 'shows a mortality signal that the invader lacks', neutral: 'shows no mortality signal, like the invader' },
};

const signed = (value, digits) => value.toFixed(digits).replace('-', '−');
const bounds = (entry) => (entry.se === undefined ? [entry.low, entry.high] : [entry.value - entry.se, entry.value + entry.se]);

export function renderGalipaud(root, data, { onShowTest }) {
  const { lineages, invader, note } = data.figures.galipaud;
  const height = MARGIN.top + ROW * (lineages.length + 1) + MARGIN.bottom;
  const plot = s('svg', { viewBox: `0 0 ${WIDTH} ${height}`, class: 'plot', role: 'group', 'aria-label': 'Seven native lineages compared with the invader' });
  const readout = h('div', { class: 'readout', 'aria-live': 'polite' });
  const state = { measure: 'prevalence', lineage: 'Gf-VII' };

  function draw() {
    const measure = MEASURES[state.measure];
    const [min, max] = measure.domain;
    const x = (value) => MARGIN.left + ((value - min) / (max - min)) * (WIDTH - MARGIN.left - MARGIN.right);
    const bottom = height - MARGIN.bottom;
    const [low, high] = bounds(invader[state.measure]);
    const order = [invader, ...lineages];

    plot.replaceChildren(
      ...measure.ticks.map((tick) => s('line', { x1: x(tick), x2: x(tick), y1: MARGIN.top - 6, y2: bottom, class: tick === 0 ? 'axis' : 'grid' })),
      ...measure.ticks.map((tick) => s('text', { x: x(tick), y: bottom + 18, class: 'tick', 'text-anchor': 'middle' }, String(tick).replace('-', '−'))),
      s('text', { x: WIDTH - MARGIN.right, y: height - 6, class: 'axis-title', 'text-anchor': 'end' }, measure.axis),
      s('rect', { x: x(low), y: MARGIN.top - 6, width: x(high) - x(low), height: bottom - MARGIN.top + 6, class: 'band-range' }),
      ...order.map((lineage, index) => {
        const isInvader = lineage === invader;
        const entry = lineage[state.measure];
        const [from, to] = bounds(entry);
        const cy = MARGIN.top + ROW * index + ROW / 2;
        const verdict = isInvader ? null : lineageVerdict(state.measure, lineage, invader);
        const text = `${isInvader ? invader.name : lineage.id}: ${signed(entry.value, measure.digits)}`;
        const row = s('g', {
          class: `lineage${lineage.id === state.lineage ? ' is-selected' : ''}`,
          ...(isInvader ? {} : {
            tabindex: 0, role: 'button', 'aria-pressed': String(lineage.id === state.lineage), 'data-lineage': lineage.id,
            'aria-label': `${text}, ${verdictLabel(verdict).toLowerCase()}`,
            onclick: () => choose(lineage.id),
            onkeydown: (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(lineage.id, true); } },
          }),
        },
        s('rect', { x: 0, y: cy - ROW / 2 + 2, width: WIDTH, height: ROW - 4, class: 'lineage-hit' }),
        s('text', { x: 10, y: cy + 5, class: isInvader ? 'row-label row-label-invader' : 'row-label' }, isInvader ? invader.name : lineage.id),
        s('line', { x1: x(from), x2: x(to), y1: cy, y2: cy, class: 'interval' }),
        isInvader ? s('rect', { x: x(entry.value) - 5, y: cy - 5, width: 10, height: 10, class: 'invader-mark' }) : verdictShape(verdict, x(entry.value), cy, 7));
        return attachTooltip(row, `${text} (${signed(from, measure.digits)} to ${signed(to, measure.digits)})`);
      }),
      s('text', { x: x((low + high) / 2), y: 16, class: 'reference-text', 'text-anchor': 'middle' }, 'Invader'));
  }

  function describe() {
    const lineage = lineages.find((item) => item.id === state.lineage);
    const test = data.testById[MEASURES[state.measure].test];
    const flagged = lineage.id === 'Gf-VII' && state.measure === 'prevalence';
    readout.replaceChildren(
      h('h4', {}, `If the native is ${lineage.id}`),
      h('ul', { class: 'readout-list' }, Object.entries(MEASURES).map(([id]) => {
        const verdict = lineageVerdict(id, lineage, invader);
        return h('li', { class: id === state.measure ? 'is-current' : '' }, verdictTag(verdict), h('span', {}, `It ${REASON[id][verdict]}.`));
      })),
      flagged ? h('p', { class: 'stat' }, 'The paper’s text calls this pair similar. The letters in its Figure 2 say they differ, and the app follows the figure.') : '',
      state.measure === 'mortality' && lineage.mortality.weak ? h('p', { class: 'stat' }, 'The authors read a mortality signal here, but neither curve parameter differs significantly from zero.') : '',
      sourceLinks(test.src.E, data),
      showOnMap(test.id, onShowTest));
  }

  function choose(id, keepFocus = false) {
    state.lineage = id;
    draw();
    describe();
    if (keepFocus) plot.querySelector(`[data-lineage="${id}"]`).focus();
  }

  root.append(
    segmented({
      name: 'measure', legend: 'Measure', value: state.measure,
      options: Object.entries(MEASURES).map(([id, measure]) => ({ id, label: measure.label })),
      onChange: (id) => { state.measure = id; draw(); describe(); },
    }),
    h('p', { class: 'hint' }, 'Select a row to change the native lineage.'),
    h('div', { class: 'panel-grid' }, h('div', { class: 'plot-frame' }, plot), readout),
    h('p', { class: 'figure-note' }, note, ' For mortality, a value at or below zero means that load stops rising or falls in large hosts. The verdict follows the authors’ grouping of the curves.'),
    valuesTable('Values behind the figure', ['Lineage', 'Prevalence, %', 'Letters', 'Abundance', 'Letters', 'β1 (S.E.)', 'Mortality signal'],
      [invader, ...lineages].map((lineage) => [lineage.id === 'Gr' ? h('i', {}, invader.name) : lineage.id, lineage.prevalence.value, [...lineage.prevalence.letters].join(', '), lineage.abundance.value, [...lineage.abundance.letters].join(', '), `${signed(lineage.mortality.value, 2)} (${lineage.mortality.se})`, lineage.mortality.signal ? 'yes' : 'no'])));
  draw();
  describe();
  return (measure) => chooseOption(root, 'measure', measure);
}
