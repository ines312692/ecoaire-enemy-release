import { RELATIONS } from '../comparison.js';
import { h, s } from '../dom.js';
import { compareTests } from '../logic.js';
import { pips, resultInWords, verdictIcon } from '../shared.js';
import { pairPanel, testPanel } from './side-panel.js';

/**
 * Studies in rows, the chain of claims in columns, and each test in the cell of
 * the claim it addresses. Empty cells stay visible, because they are a finding.
 *
 * All interaction goes through one state object:
 *   claim    the definition the reader has picked, or null
 *   a, b     the selected tests; b is only set for a comparison
 *   picking  true while the reader is choosing the tests to compare
 */
export function renderEvidence(root, data, { onShowData }) {
  const { claims } = data.hypothesis;
  const layout = document.getElementById('evidence-layout');
  const panel = document.getElementById('side-panel');
  const finding = document.getElementById('finding');
  const generalFinding = finding.textContent;
  const state = { claim: null, a: null, b: null, picking: false };
  const buttons = new Map();
  const claimButtons = [];
  const cells = [];

  const status = h('p', { class: 'map-status', 'aria-live': 'polite' });
  const compareButton = h('button', { type: 'button', class: 'button', onclick: () => (state.picking ? cancelCompare() : startCompare(null)) });
  const resetButton = h('button', { type: 'button', class: 'button', onclick: () => pickClaim(null) }, 'Show all claims');
  const link = s('svg', { class: 'pair-link', 'aria-hidden': 'true' });
  const linkLabel = h('span', { class: 'pair-label', 'aria-hidden': 'true', hidden: true });

  function set(changes) {
    Object.assign(state, changes);
    render();
  }
  const openTest = (id) => set({ a: id, b: null, picking: false });
  const openPair = (a, b) => set({ a, b, picking: false });
  const pickClaim = (id) => set({ claim: state.claim === id ? null : id });
  const startCompare = (id) => set({ a: id, b: null, picking: true });
  const cancelCompare = () => set({ a: null, b: null, picking: false });

  function close() {
    const opener = buttons.get(state.a);
    set({ a: null, b: null });
    opener?.focus({ preventScroll: true });
  }

  function step(direction) {
    const index = data.tests.findIndex((test) => test.id === state.a);
    openTest(data.tests[(index + direction + data.tests.length) % data.tests.length].id);
  }

  function clickTest(id) {
    if (!state.picking) openTest(id);
    else if (!state.a) set({ a: id });
    else if (state.a !== id) openPair(state.a, id);
  }

  /** Join the two compared tests with a line and name the kind of difference. */
  function drawLink() {
    const visible = Boolean(state.b);
    link.replaceChildren();
    linkLabel.hidden = !visible;
    if (!visible) return;

    const frame = frameNode.getBoundingClientRect();
    const box = (id) => {
      const rect = buttons.get(id).getBoundingClientRect();
      return { left: rect.left - frame.left, right: rect.right - frame.left, y: rect.top - frame.top + rect.height / 2 };
    };
    const [first, second] = [box(state.a), box(state.b)].sort((one, two) => one.left - two.left);
    const sameColumn = Math.abs(first.left - second.left) < 4;
    const bend = sameColumn ? 46 : Math.max(40, (second.left - first.right) / 2);
    const end = sameColumn ? { x: second.right, c: second.right + bend } : { x: second.left, c: second.left - bend };
    const curve = [[first.right, first.y], [first.right + bend, first.y], [end.c, second.y], [end.x, second.y]];

    link.append(
      s('path', { d: `M${first.right} ${first.y}C${first.right + bend} ${first.y} ${end.c} ${second.y} ${end.x} ${second.y}` }),
      s('circle', { cx: first.right, cy: first.y, r: 5 }),
      s('circle', { cx: end.x, cy: second.y, r: 5 }));

    const relation = RELATIONS[compareTests(data.testById[state.a], data.testById[state.b], data.facets).relation];
    linkLabel.textContent = relation.label;
    linkLabel.className = `pair-label pair-label-${relation.kind}`;
    linkLabel.style.transform = 'none';
    placeLabel(curve, sameColumn, frame);
  }

  /**
   * Put the label on the line where it hides no other test. Points are tried
   * from the middle of the curve outwards; the middle is kept if none is free.
   */
  function placeLabel(curve, sameColumn, frame) {
    const { width, height } = linkLabel.getBoundingClientRect();
    const obstacles = [...frameNode.querySelectorAll('.test, .not-tested')]
      .filter((node) => node !== buttons.get(state.a) && node !== buttons.get(state.b))
      .map((node) => node.getBoundingClientRect())
      .map((rect) => ({ left: rect.left - frame.left, right: rect.right - frame.left, top: rect.top - frame.top, bottom: rect.bottom - frame.top }));
    const at = (step, shift) => {
      const [x, y] = pointOnCurve(curve, step);
      const left = (sameColumn ? x + 8 : x - width / 2) + shift[0];
      const top = y - height / 2 + shift[1];
      return { left, top, right: left + width, bottom: top + height };
    };
    const gap = 4;
    const overlap = (box) => obstacles.reduce((sum, rect) => sum
      + Math.max(0, Math.min(box.right + gap, rect.right) - Math.max(box.left - gap, rect.left))
      * Math.max(0, Math.min(box.bottom + gap, rect.bottom) - Math.max(box.top - gap, rect.top)), 0);
    const steps = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82];
    const shifts = [[0, 0], [0, -height * 0.75], [0, height * 0.75], [-width * 0.35, 0], [width * 0.35, 0]];
    const candidates = shifts.flatMap((shift) => steps.map((step) => at(step, shift)));
    const box = candidates.find((candidate) => overlap(candidate) === 0)
      ?? candidates.reduce((best, candidate) => (overlap(candidate) < overlap(best) ? candidate : best));
    linkLabel.style.left = `${box.left}px`;
    linkLabel.style.top = `${box.top}px`;
  }

  function render() {
    const { claim, a, b, picking } = state;
    for (const [id, button] of buttons) button.setAttribute('aria-pressed', String(id === a || id === b));
    for (const { id, button } of claimButtons) button.setAttribute('aria-pressed', String(id === claim));
    for (const { id, node } of cells) {
      node.classList.toggle('is-dimmed', claim !== null && id !== claim);
      node.classList.toggle('is-chosen', id === claim);
    }

    finding.textContent = claim ? data.claimById[claim].answer : generalFinding;
    resetButton.hidden = !claim;
    compareButton.textContent = picking ? 'Cancel' : 'Compare two tests';
    if (picking) status.textContent = a ? `“${data.testById[a].name}” selected. Now select a second test.` : 'Select the first test on the map.';
    else status.textContent = 'Select a claim to see what the studies found, or a test to read its hypothesis, operationalization, context and evidence.';
    root.classList.toggle('is-picking', picking);
    root.classList.toggle('has-pair', Boolean(b));

    const isOpen = Boolean(a) && !picking;
    if (isOpen) {
      const actions = { onClose: close, onStep: step, onCompare: startCompare, onShowData, onRestart: () => startCompare(null) };
      panel.replaceChildren(h('div', { class: 'panel-inner' }, b
        ? pairPanel(data.testById[a], data.testById[b], data, actions)
        : testPanel(data.testById[a], data, actions)));
      panel.scrollTop = 0;
    }
    panel.inert = !isOpen;
    layout.classList.toggle('is-open', isOpen);

    const url = new URL(location.href);
    url.searchParams.delete('test');
    url.searchParams.delete('compare');
    if (isOpen) url.searchParams.set(b ? 'compare' : 'test', b ? `${a},${b}` : a);
    history.replaceState(null, '', url);
    drawLink();
  }

  function testButton(test) {
    const button = h('button', {
      type: 'button', class: test.outcomes.length > 1 ? 'test' : 'test test-single', 'aria-pressed': 'false',
      'aria-label': `${test.name}, ${resultInWords(test)}`, onclick: () => clickTest(test.id),
    }, h('span', {}, test.name), pips(test));
    buttons.set(test.id, button);
    return button;
  }

  function claimButton(claim) {
    const button = h('button', { type: 'button', class: 'claim-button', 'aria-pressed': 'false', onclick: () => pickClaim(claim.id) },
      h('span', { class: 'step' }, claim.step), claim.short);
    claimButtons.push({ id: claim.id, button });
    return button;
  }

  function claimCell(tag, claim, attributes, ...children) {
    const node = h(tag, attributes, ...children);
    cells.push({ id: claim.id, node });
    return node;
  }

  function studyRow(study) {
    const testsOf = (claim) => data.tests.filter((test) => test.study === study.id && test.facets.claim === claim.id);
    return h('tr', {},
      h('th', { scope: 'row' },
        h('span', { class: 'study-name' }, study.label),
        h('span', { class: 'study-system' }, `${study.system}, ${study.place}`)),
      claims.map((claim, index) => {
        const tests = testsOf(claim);
        const isGoal = index === claims.length - 1;
        return claimCell('td', claim, { class: tests.length || isGoal ? null : 'is-empty' },
          h('span', { class: 'cell-claim' }, `${claim.step}. ${claim.short}`),
          tests.length ? tests.map(testButton) : h('span', { class: 'not-tested' }, isGoal ? 'Not measured' : 'Not tested'));
      }));
  }

  const frameNode = h('div', { class: 'map-frame' },
    h('table', { class: 'map' },
      h('caption', { class: 'visually-hidden' }, 'Tests in each study, placed on the claim they address'),
      h('thead', {}, h('tr', {}, h('td', {}), claims.map((claim) => claimCell('th', claim, { scope: 'col' }, claimButton(claim))))),
      h('tbody', {}, data.studies.map(studyRow))),
    link, linkLabel);

  root.append(
    h('div', { class: 'map-tools' }, status, resetButton, compareButton),
    h('div', { class: 'claim-chips' }, claims.map(claimButton)),
    frameNode,
    h('ul', { class: 'legend' }, Object.entries(data.verdicts).map(([id, verdict]) =>
      h('li', {}, verdictIcon(id), h('span', {}, h('strong', {}, verdict.label), ` ${verdict.rule}`)))));

  // The map changes width while the panel slides in, so the line has to follow.
  new ResizeObserver(drawLink).observe(frameNode);
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || document.getElementById('evidence').hidden) return;
    if (state.picking) cancelCompare();
    else if (state.a) close();
  });

  const query = new URL(location.href).searchParams;
  const [pairA, pairB] = (query.get('compare') ?? '').split(',');
  if (data.testById[pairA] && data.testById[pairB]) Object.assign(state, { a: pairA, b: pairB });
  else if (data.testById[query.get('test')]) state.a = query.get('test');
  render();

  return { openTest, startCompare: () => startCompare(null) };
}

/** Point at step t (0 to 1) on a cubic Bézier curve given by four [x, y] points. */
function pointOnCurve([p0, p1, p2, p3], t) {
  const u = 1 - t;
  const weights = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1].map((axis) => weights.reduce((sum, w, i) => sum + w * [p0, p1, p2, p3][i][axis], 0));
}
