import { h, s } from './dom.js';
import { countVerdicts, sourceUrl } from './logic.js';

const VERDICT_LABELS = {
  supports: 'Supports',
  neutral: 'Neutral',
  contradicts: 'Contradicts',
  mixed: 'Mixed',
};

/** Shape for a verdict at (x, y). Shape and colour both carry the meaning. */
export function verdictShape(verdict, x, y, r = 6) {
  if (verdict === 'supports') return s('circle', { cx: x, cy: y, r, class: 'v-supports' });
  if (verdict === 'neutral') return s('circle', { cx: x, cy: y, r: r - 1, class: 'v-neutral' });
  const d = r * 1.2;
  return s('path', { d: `M${x} ${y - d}L${x + d} ${y}L${x} ${y + d}L${x - d} ${y}Z`, class: 'v-contradicts' });
}

/** Verdict symbol for use inside running text. */
export function verdictIcon(verdict) {
  return s('svg', { class: 'icon', viewBox: '0 0 16 16', 'aria-hidden': 'true' }, verdictShape(verdict, 8, 8, 6));
}

export function verdictLabel(verdict) {
  return VERDICT_LABELS[verdict];
}

export function verdictTag(verdict, text = verdictLabel(verdict)) {
  return h('span', { class: 'verdict' }, verdict === 'mixed' ? null : verdictIcon(verdict), text);
}

/** One symbol per comparison inside a test. */
export function pips(test) {
  const verdicts = test.outcomes.flatMap((outcome) => Array(outcome.n).fill(outcome.verdict));
  const width = verdicts.length * 16;
  return s('svg', { class: 'pips', viewBox: `0 0 ${width} 16`, width, height: 16, 'aria-hidden': 'true' },
    verdicts.map((verdict, index) => verdictShape(verdict, index * 16 + 8, 8, 6)));
}

/** The same result in words, for example "4 support, 1 neutral, 2 contradict". */
export function resultInWords(test) {
  const plural = { supports: 'support', neutral: 'neutral', contradicts: 'contradict' };
  return Object.entries(countVerdicts(test))
    .filter(([, n]) => n > 0)
    .map(([verdict, n]) => {
      if (test.outcomes.length === 1) return verdictLabel(verdict);
      return `${n} ${n > 1 ? plural[verdict] : verdict}`;
    })
    .join(', ');
}

/** Links to the exact passages, figures and tables behind a statement. */
export function sourceLinks(ids, { sources, studyById }) {
  return h('ul', { class: 'sources', 'aria-label': 'Sources' },
    ids.map((id) => {
      const source = sources[id];
      const study = studyById[source.study];
      return h('li', {}, h('a', {
        href: sourceUrl(source, study), target: '_blank', rel: 'noopener',
        class: `source source-${source.kind}`,
        title: source.find ? 'Opens the paper at this passage' : `Opens this ${source.kind} in the paper`,
      }, source.about ? `${source.where}, ${source.about}` : source.where));
    }));
}

/** Button that leads from a figure back to the test on the map. */
export function showOnMap(testId, onShowTest) {
  return h('button', { type: 'button', class: 'button', onclick: () => onShowTest(testId) }, 'Show this test on the map');
}

const ICONS = {
  sheath: ['M5 20C15 7 36 7 47 20C36 33 15 33 5 20Z', 'M47 20L59 11V29Z', 'M23 11.5C27 17 27 23 23 28.5', 'M14 17.5v.01'],
  galipaud: ['M9 21C12 8 34 3 46 12C54 18 55 27 49 34C47 26 41 21 33 20C25 19 17 23 9 21Z', 'M20 11.5L23 20M29 8.5L31 20M39 9L38 22M47 13L44 26', 'M22 21L19 32M28 20.5L27 33M34 21L36 33', 'M9 21L1 15M9 21L1 23'],
  huang: ['M32 38V5', 'M32 15C26 15 21 11 19 5M32 15C38 15 43 11 45 5', 'M32 24C25 24 19 20 16 13M32 24C39 24 45 20 48 13', 'M32 33C25 33 19 30 15 24M32 33C39 33 45 30 49 24'],
};

/** Line drawing of the invader: a fish, an amphipod or a water plant. */
export function studyIcon(id) {
  return s('svg', { class: 'study-icon', viewBox: '0 0 62 40', 'aria-hidden': 'true' }, ICONS[id].map((d) => s('path', { d })));
}
