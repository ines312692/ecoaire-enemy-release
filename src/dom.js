const SVG_NS = 'http://www.w3.org/2000/svg';

function append(node, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child);
  }
  return node;
}

function setAttributes(node, attributes) {
  for (const [name, value] of Object.entries(attributes)) {
    if (value === null || value === undefined || value === false) continue;
    if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else node.setAttribute(name, value === true ? '' : value);
  }
}

/** Create an HTML element: h('p', { class: 'note' }, 'Text', childNode). */
export function h(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  setAttributes(node, attributes);
  return append(node, children);
}

/** Create an SVG element with the same signature as h(). */
export function s(tag, attributes = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  setAttributes(node, attributes);
  return append(node, children);
}

const LATIN = /^(Gammarus roeseli|Myriophyllum aquaticum|G\. (roeseli|fossarum|pulex))$/;
const LINEAGE = /^G[fp]-[A-Z]+$/;
const NAMES = /(Gammarus roeseli|Myriophyllum aquaticum|G\. roeseli|G\. fossarum|G\. pulex|G[fp]-[A-Z]+)/;

/** Set species names in italics and keep lineage codes such as Gp-D on one line. */
export function withNames(text) {
  return text.split(NAMES).map((part) => {
    if (LATIN.test(part)) return h('i', {}, part);
    if (LINEAGE.test(part)) return h('span', { class: 'nowrap' }, part);
    return part;
  });
}

/** Choose an option of a segmented control from code, as if it had been clicked. */
export function chooseOption(root, name, value) {
  root.querySelector(`input[name="${name}"][value="${value}"]`).click();
}

/** Radio buttons drawn as one segmented control. */
export function segmented({ name, legend, options, value, onChange }) {
  const id = (option) => `${name}-${option.id}`;
  return h('fieldset', { class: 'segmented' },
    h('legend', {}, legend),
    h('div', { class: 'segmented-options' },
      options.map((option) => [
        h('input', {
          type: 'radio', name, id: id(option), value: option.id,
          checked: option.id === value,
          onchange: () => onChange(option.id),
        }),
        h('label', { for: id(option) }, option.label),
      ])));
}

const tooltip = h('div', { class: 'tooltip', role: 'status', hidden: true });

/** Show a short text next to a mark on hover and on keyboard focus. */
export function attachTooltip(node, text) {
  if (!tooltip.isConnected) document.body.append(tooltip);
  const show = () => {
    tooltip.textContent = text;
    tooltip.hidden = false;
    const mark = node.getBoundingClientRect();
    const box = tooltip.getBoundingClientRect();
    const left = mark.left + mark.width / 2 - box.width / 2;
    const above = mark.top - box.height - 8;
    tooltip.style.left = `${Math.max(8, Math.min(left, document.documentElement.clientWidth - box.width - 8))}px`;
    tooltip.style.top = `${above < 8 ? mark.bottom + 8 : above}px`;
  };
  const hide = () => { tooltip.hidden = true; };
  node.addEventListener('pointerenter', show);
  node.addEventListener('pointerleave', hide);
  node.addEventListener('focus', show);
  node.addEventListener('blur', hide);
  return node;
}

/** Data table behind a chart, closed by default. */
export function valuesTable(caption, header, rows) {
  return h('details', { class: 'values' },
    h('summary', {}, 'Show the values as a table'),
    h('div', { class: 'scroll-x' },
      h('table', {},
        h('caption', {}, caption),
        h('thead', {}, h('tr', {}, header.map((cell) => h('th', { scope: 'col' }, cell)))),
        h('tbody', {}, rows.map((row) => h('tr', {},
          row.map((cell, index) => h(index ? 'td' : 'th', index ? {} : { scope: 'row' }, cell))))))));
}
