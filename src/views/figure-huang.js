import { attachTooltip, chooseOption, h, s, segmented, valuesTable } from '../dom.js';
import { partialEtaSquared } from '../logic.js';
import { showOnMap, sourceLinks, verdictTag } from '../shared.js';

const WIDTH = 640;
const ROW = 27;
const LEFT = 322;
const RIGHT = 56;

const pText = (p) => (p <= 0.001 ? 'P < 0.001' : `P = ${p.toFixed(3)}`);
const percent = (value) => (value < 0.001 ? '<0.1%' : `${(value * 100).toFixed(1)}%`);

export function renderHuang(root, data, { onShowTest }) {
  const { terms, outcomes, errorDf, note } = data.figures.huang;
  const plot = s('svg', { class: 'plot', role: 'group', 'aria-label': 'Variation explained by each term' });
  const readout = h('div', { class: 'readout', 'aria-live': 'polite' });
  const state = { outcome: 'total', filter: 'all' };

  function draw() {
    const rows = terms
      .filter((item) => state.filter === 'all' || item.term.includes('Herbivory'))
      .map((item) => ({ ...item, f: item[state.outcome][0], p: item[state.outcome][1], eta: partialEtaSquared(item[state.outcome][0], errorDf) }))
      .sort((a, b) => b.eta - a.eta);
    const max = state.filter === 'all' ? 0.8 : 0.08;
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((share) => share * max);
    const x = (value) => LEFT + (value / max) * (WIDTH - LEFT - RIGHT);
    const height = rows.length * ROW + 52;

    plot.setAttribute('viewBox', `0 0 ${WIDTH} ${height}`);
    plot.replaceChildren(
      ...ticks.map((tick) => s('line', { x1: x(tick), x2: x(tick), y1: 2, y2: rows.length * ROW + 2, class: tick ? 'grid' : 'axis' })),
      ...ticks.map((tick) => s('text', { x: x(tick), y: rows.length * ROW + 20, class: 'tick', 'text-anchor': 'middle' }, `${Math.round(tick * 100)}%`)),
      s('text', { x: WIDTH - RIGHT, y: height - 6, class: 'axis-title', 'text-anchor': 'end' }, 'Partial variation explained'),
      ...rows.map((row, index) => {
        const herbivory = row.term.includes('Herbivory');
        const significant = row.p < 0.05;
        const cy = index * ROW + ROW / 2 + 2;
        const label = row.term.join(' × ');
        const group = s('g', { tabindex: 0, role: 'img', 'aria-label': `${label}: ${percent(row.eta)}, F ${row.f}, ${pText(row.p)}` },
          s('rect', { x: 0, y: cy - ROW / 2, width: WIDTH, height: ROW, class: 'row-hit' }),
          s('text', { x: LEFT - 10, y: cy + 4, class: herbivory ? 'row-label row-label-strong' : 'row-label', 'text-anchor': 'end' }, label),
          s('rect', { x: x(0), y: cy - 7, width: Math.max(1.5, x(row.eta) - x(0)), height: 14, class: herbivory ? 'bar bar-herbivory' : 'bar' }),
          s('text', { x: x(row.eta) + 8, y: cy + 4, class: significant ? 'bar-value is-significant' : 'bar-value' }, percent(row.eta)));
        return attachTooltip(group, `${label}: F = ${row.f}, ${pText(row.p)}`);
      }));

    const herbivory = rows.filter((row) => row.term.includes('Herbivory'));
    const main = herbivory.find((row) => row.term.length === 1);
    const hits = herbivory.filter((row) => row.p < 0.05);
    readout.replaceChildren(
      h('h4', {}, outcomes.find((item) => item.id === state.outcome).label),
      h('ul', { class: 'readout-list' },
        h('li', {}, verdictTag('neutral'), h('span', {}, `Herbivory alone explains ${percent(main.eta)} (${pText(main.p)}).`)),
        hits.length
          ? h('li', {}, verdictTag('supports', 'Supports, in one treatment'), h('span', {}, `Of the terms with herbivory, only the four-way interaction is significant: ${percent(hits[0].eta)} (${pText(hits[0].p)}).`))
          : h('li', {}, h('span', {}, 'No term that includes herbivory reaches significance.'))),
      h('p', { class: 'stat' }, 'For scale, planting density alone reaches 72% for total biomass.'),
      sourceLinks(['huang-tab1', 'huang-res-interaction'], data),
      state.outcome === 'total' ? showOnMap('huang-main', onShowTest) : '');
  }

  root.append(
    h('div', { class: 'controls' },
      segmented({ name: 'outcome', legend: 'Response', value: 'total', options: outcomes, onChange: (id) => { state.outcome = id; draw(); } }),
      segmented({ name: 'terms', legend: 'Terms', value: 'all', options: [{ id: 'all', label: 'All fifteen' }, { id: 'herbivory', label: 'With herbivory (zoomed)' }], onChange: (id) => { state.filter = id; draw(); } })),
    h('ul', { class: 'legend' },
      h('li', {}, h('span', { class: 'swatch bar-herbivory' }), 'Includes herbivory'),
      h('li', {}, h('span', { class: 'swatch bar' }), 'Other terms'),
      h('li', {}, h('strong', {}, 'Bold value'), ' P below 0.05')),
    h('div', { class: 'panel-grid' }, h('div', { class: 'plot-frame' }, plot), readout),
    h('p', { class: 'figure-note' }, note),
    valuesTable('F and P values, Table 1', ['Term', ...outcomes.map((item) => item.label)],
      terms.map((item) => [item.term.join(' × '), ...outcomes.map(({ id }) => `F = ${item[id][0]}, ${pText(item[id][1])}`)])));
  draw();
  return (outcome) => chooseOption(root, 'outcome', outcome);
}
