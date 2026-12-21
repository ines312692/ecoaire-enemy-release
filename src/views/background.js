import { attachTooltip, h, s, valuesTable } from '../dom.js';

const TALLY = [
  ['supported', 'Supported', 'bar-supports'],
  ['undecided', 'Undecided', 'bar-neutral'],
  ['questioned', 'Questioned', 'bar-contradicts'],
];

function stackedBar(node) {
  const total = TALLY.reduce((sum, [key]) => sum + node[key], 0);
  const width = 560;
  let x = 0;
  const segments = TALLY.map(([key, label, className]) => {
    const size = (node[key] / total) * width;
    const share = Math.round((node[key] / total) * 100);
    const group = s('g', { tabindex: 0, role: 'img', 'aria-label': `${label}: ${node[key]} of ${total} publications, ${share}%` },
      s('rect', { x, y: 0, width: size - 2, height: 26, class: className }),
      s('text', { x: x + 8, y: 18, class: `bar-text ${className}-text` }, String(node[key])));
    x += size;
    return attachTooltip(group, `${label}: ${node[key]} of ${total} publications (${share}%)`);
  });
  return h('div', { class: 'tally' },
    h('p', { class: 'tally-label' }, node.label, h('span', {}, ` ${total} publications`)),
    s('svg', { viewBox: `0 0 ${width} 26`, class: 'tally-bar' }, segments));
}

export function renderBackground(root, { hypothesis }) {
  const { network, sheet, formalisation } = hypothesis;
  root.append(
    h('div', { class: 'columns' },
      h('div', {},
        h('blockquote', {}, network.definition),
        h('p', {}, 'That is the wording used in the ', h('a', { href: network.url }, 'Hi Knowledge network'),
          '. It packs a chain of claims into one sentence. A species is moved, it leaves its enemies behind, it faces fewer of them than its new neighbours do, it suffers less, it grows better, and so it spreads.'),
        h('p', {}, 'The experts behind the network already separate two of these links. Their counts show why that matters: publications tend to support the claim that invaders are released, and tend to question the claim that release makes them perform better.')),
      h('figure', { class: 'block' },
        h('figcaption', {}, 'What the publications in the network say'),
        h('ul', { class: 'legend' }, TALLY.map(([, label, className]) => h('li', {}, h('span', { class: `swatch ${className}` }), label))),
        network.nodes.map(stackedBar),
        valuesTable('Publications per node in the Hi Knowledge network', ['Node', 'Supported', 'Undecided', 'Questioned'],
          network.nodes.map((node) => [node.label, node.supported, node.undecided, node.questioned])))),
    h('div', { class: 'block' },
      h('h3', {}, 'Why these three studies'),
      h('p', {}, 'The ', h('a', { href: sheet.url }, 'expert-annotated sheet'), ` behind the network holds ${sheet.annotations} annotated tests. Only ${sheet.freshwaterAnnotations} of them, from ${sheet.freshwaterPapers} papers, are freshwater. Of those, ${sheet.freshwaterInfestation} measure infestation, ${sheet.freshwaterPerformance} measure performance and none is an experiment.`),
      h('p', {}, `One study was therefore taken from the sheet as an expert-coded anchor, and two were chosen to reach the links it leaves thin. Both appeared after the sheet’s last literature search on ${sheet.lastSearch}. Each claim is tied to a published formal statement from `,
        h('a', { href: formalisation.url }, formalisation.label), '.')),
  );
}
